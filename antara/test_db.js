const { MongoClient } = require('mongodb');
const uri = "mongodb+srv://kartikeya16sharma:1WF5kiH1QarHWn44@antara.fziyuyo.mongodb.net/";
async function run() {
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db('test'); // Next.js default is usually 'test' for mongoose if not specified
    const logs = db.collection('dailylogs');
    const recentLogs = await logs.find().sort({date: -1}).limit(2).toArray();
    console.log(JSON.stringify(recentLogs, null, 2));
  } finally {
    await client.close();
  }
}
run();
