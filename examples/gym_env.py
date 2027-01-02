"""Play RL-studio training cases through Gymnasium. Tested with gymnasium 1.4.0.

    pip install "gymnasium>=1.0,<2"
    rl-studio generate examples/engineering.csv --allow-training --out gym.sandbox.json
    python examples/gym_env.py gym.sandbox.json
"""

import json
import sys

import gymnasium as gym


class SandboxEnv(gym.Env):
    """One decision per episode: +1 for the labeled action, -1 otherwise."""

    metadata = {"render_modes": []}

    def __init__(self, path):
        with open(path, encoding="utf-8") as file:
            data = json.load(file)
        if data.get("format") != "ipto.bandit.v1":
            raise ValueError("Unknown sandbox format")
        # The held-out evaluation cases are never read.
        self._cases = data["train"]
        self.actions = tuple(data["actions"])
        texts = [case["observation"] for case in self._cases]
        self.observation_space = gym.spaces.Text(
            min_length=1,
            max_length=max(map(len, texts)),
            charset="".join(sorted(set("".join(texts)))),
        )
        self.action_space = gym.spaces.Discrete(len(self.actions))
        self._current = None

    def reset(self, *, seed=None, options=None):
        """Draw a random training case, or choose one with options={"case": 0}."""
        super().reset(seed=seed)
        case = (options or {}).get("case")
        if case is None:
            case = int(self.np_random.integers(len(self._cases)))
        elif type(case) is not int or not 0 <= case < len(self._cases):
            raise ValueError("Unknown training case")
        self._current = self._cases[case]
        return self._current["observation"], {"case": case}

    def step(self, action):
        if self._current is None:
            raise RuntimeError("Reset before stepping")
        if not self.action_space.contains(action):
            raise ValueError("Invalid action")
        case, self._current = self._current, None
        reward = 1.0 if action == case["target"] else -1.0
        return case["observation"], reward, True, False, {}


if __name__ == "__main__":
    env = SandboxEnv(sys.argv[1])
    observation, info = env.reset(seed=42)
    print(f"Case {info['case']}: {observation}")
    for number, name in enumerate(env.actions):
        print(number, name)
    _, reward, terminated, truncated, _ = env.step(int(input("Action number: ")))
    print({"reward": reward, "terminated": terminated, "truncated": truncated})
