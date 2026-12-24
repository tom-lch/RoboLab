"""Optional numerical cross-check of browser data against the original MJCF."""

import hashlib
import json
from pathlib import Path
import subprocess

import mujoco as mj
import numpy as np


WEB = Path(__file__).resolve().parent
ROOT = WEB / "rizon4"
for name, expected in json.loads((ROOT / "SOURCE.json").read_text())["sha256"].items():
    if name.endswith((".obj", ".xml")):
        assert hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == expected, name

model = mj.MjModel.from_xml_path(str(ROOT / "flexiv_rizon4.xml"))
data = mj.MjData(model)
cases = list(json.loads((WEB / "poses.json").read_text()).values())
cases.append([0] * 7)
cases.extend(np.random.default_rng(1134).uniform(*model.jnt_range.T, (100, 7)).tolist())
script = r"""
const fs = require("node:fs"), vm = require("node:vm");
const code = ["model","arm-data","kinematics","arm-lessons","arm-lab","motion-control","interaction-control","line-servo","belt-pick","visual-servo"]
  .map(file => fs.readFileSync(file+".js","utf8")).join("\n");
const {chain,armState,armQuaternion,pathSeries,contactRun,contactPose,interactionFields,linePose,lineReplay,lineLabs,beltPick,cameraLab}=vm.runInNewContext(code+"\n({chain,armState,armQuaternion,pathSeries,contactRun,contactPose,interactionFields,linePose,lineReplay,lineLabs,beltPick,cameraLab})");
const cases=JSON.parse(fs.readFileSync(0,"utf8"));
const extra=[];
for (let scene=0; scene<2; scene++) {
  for (let mode=0; mode<4; mode++) {
    for (const {q} of pathSeries(scene,mode).samples) extra.push(q);
  }
}
const settings=interactionFields.slice(2).map(field=>field[3]);
for(let mode=0;mode<5;mode++) {
  for (const f of contactRun(mode,settings).frames) extra.push(contactPose(f,settings.at(-1)).q);
}
for(const [id, lab] of Object.entries(lineLabs)) {
  const args=lab.fields.map(f=>Array.isArray(f[1])?f[2]:f[3]);
  for(const frame of lineReplay(id,args)) extra.push(linePose(frame,id==="belt"?args[4]:0).q);
}
const pickArgs=beltPick.fields.map(f=>Array.isArray(f[1])?f[2]:f[3]);
for(const frame of beltPick.simulate(pickArgs)) extra.push(beltPick.pose(frame,pickArgs[6],pickArgs[7]).q);
const cameraSettings=cameraLab.fields.map(f=>Array.isArray(f[1])?f[2]:f[3]);
for(const run of cameraLab.compare(cameraSettings)) {
  for(const frame of run) extra.push(frame.q);
}
console.log(JSON.stringify([chain.map(c=>c[3]),extra,cases.concat(extra).map(q=>{
  const s=armState(q,0);
  return [s.info.links,s.p,s.columns,armQuaternion(s.info.R)];
})]));
"""
result = subprocess.run(
    ["node", "-e", script], cwd=WEB, input=json.dumps(cases),
    stdout=subprocess.PIPE, text=True, check=True,
)
limits, extra, outputs = json.loads(result.stdout)
assert len(extra) == 808 + 5 * 241 + 2 * 191 + 201 + 2 * 101
cases.extend(extra)
np.testing.assert_allclose(limits, model.jnt_range, rtol=0, atol=1e-12)
assert len(outputs) == len(cases)
for q, (links, p, columns, quat) in zip(cases, outputs):
    data.qpos[:] = q
    mj.mj_forward(model, data)
    # The browser defines TCP along local Z, 160 mm past the link7 origin.
    tcp = data.xpos[-1] + 0.160 * data.xmat[-1].reshape(3, 3)[:, 2]
    jac = np.zeros((6, 7))
    mj.mj_jac(model, data, jac[:3], jac[3:], tcp, model.nbody - 1)
    jac[:3] *= 1000
    rotation = np.zeros(9)
    mj.mju_quat2Mat(rotation, np.array(quat))
    for actual, expected in [
        ([link["p"] for link in links], data.xpos[1:] * 1000),
        ([link["R"] for link in links], data.xmat[1:]),
        (p, tcp * 1000),
        (np.transpose(columns), jac),
        (rotation, data.xmat[-1]),
    ]:
        np.testing.assert_allclose(actual, expected, atol=1e-8, rtol=0)
print(f"Verified original Rizon 4 assets, joint ranges and {len(cases)} poses against MuJoCo.")
