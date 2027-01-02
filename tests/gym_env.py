"""Run from the repository root after `cargo build --locked`, with gymnasium installed."""

import json
import subprocess
import sys
import tempfile
import warnings
from pathlib import Path

from gymnasium.utils.env_checker import check_env

sys.path.insert(0, "examples")
from gym_env import SandboxEnv  # noqa: E402

BIN = Path("target/debug/rl-studio" + (".exe" if sys.platform == "win32" else ""))
PLAY = """
import { readFileSync } from "node:fs";
import { environment } from "./examples/play.mjs";
const data = JSON.parse(readFileSync(process.argv[1]));
const env = environment(data);
console.log(JSON.stringify(data.train.map((_, i) => data.actions.map((_, a) => {
  const { observation } = env.reset(i);
  return { observation, ...env.step(a) };
}))));
"""


def refuses(error, call):
    try:
        call()
    except error:
        return
    raise AssertionError(f"Expected {error.__name__}")


for sample in ["medical", "finance", "creative", "organization", "engineering"]:
    with tempfile.TemporaryDirectory() as folder:
        path = str(Path(folder) / "gym.sandbox.json")
        subprocess.run(
            [BIN, "generate", f"examples/{sample}.csv", "--allow-training", "--out", path],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        # The same case and action must score the same here and in play.mjs.
        played = json.loads(
            subprocess.run(
                ["node", "--input-type=module", "-e", PLAY, path],
                check=True,
                capture_output=True,
                encoding="utf-8",
            ).stdout
        )
        env = SandboxEnv(path)
        with warnings.catch_warnings():
            warnings.simplefilter("error")
            check_env(SandboxEnv(path), skip_render_check=True)

    assert env.reset(seed=7) == env.reset(seed=7)

    held_out = {case["observation"] for case in data["evaluation"]}
    seen = set()
    for _ in range(1000):
        observation, info = env.reset()
        assert env.observation_space.contains(observation)
        assert set(info) == {"case"}, "nothing else may leak, least of all the answer"
        seen.add(observation)
    assert seen == {case["observation"] for case in data["train"]}
    assert not seen & held_out

    for case, row in enumerate(played):
        for action, expected in enumerate(row):
            observation, _ = env.reset(options={"case": case})
            _, reward, terminated, truncated, info = env.step(action)
            assert observation == expected["observation"]
            assert reward == expected["reward"]
            assert terminated is expected["terminated"] is True
            assert truncated is False and info == {}

    refuses(RuntimeError, lambda: env.step(0))
    env.reset()
    refuses(ValueError, lambda: env.step(len(env.actions)))
    refuses(ValueError, lambda: env.reset(options={"case": len(played)}))
    refuses(ValueError, lambda: env.reset(options={"case": -1}))

print("Passed Gymnasium checks on five samples; rewards match play.mjs")
