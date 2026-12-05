import { Schema, models, model } from "mongoose";

const CounterSchema = new Schema({ _id: String, seq: { type: Number, default: 0 } });
export const Counter = models.Counter || model("Counter", CounterSchema);

export async function nextSeq(name: string) {
  const c = await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return c.seq as number;
}
