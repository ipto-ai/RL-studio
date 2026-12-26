import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { pathToFileURL } from "node:url";

export function environment(data) {
  if (data.format !== "ipto.bandit.v1") throw Error("Unknown sandbox format");
  let current;
  return {
    reset(index = 0) {
      current = data.train[index];
      if (!current) throw Error("Unknown training episode");
      return { observation: current.observation, actions: [...data.actions] };
    },
    step(action) {
      if (!current) throw Error("Reset before stepping");
      if (
        !Number.isInteger(action) ||
        action < 0 ||
        action >= data.actions.length
      )
        throw Error("Invalid action");
      const reward = action === current.target ? 1 : -1;
      current = undefined;
      return { reward, terminated: true };
    },
  };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = environment(JSON.parse(readFileSync(process.argv[2])));
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const { observation, actions } = env.reset();
    console.log(JSON.stringify(observation));
    actions.forEach((name, i) => console.log(i, JSON.stringify(name)));
    const answer = await rl.question("Action number: ");
    console.log(env.step(answer.trim() === "" ? NaN : Number(answer)));
  } finally {
    rl.close();
  }
}
