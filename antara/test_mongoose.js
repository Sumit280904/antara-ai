require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

const Schema = mongoose.Schema;
const dailyLogSchema = new Schema({}, { strict: false });
const DailyLog = mongoose.models.DailyLog || mongoose.model("DailyLog", dailyLogSchema);

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const logs = await DailyLog.find().sort({date: -1}).limit(2).lean();
  console.log(JSON.stringify(logs, null, 2));
  await mongoose.disconnect();
}
run();
