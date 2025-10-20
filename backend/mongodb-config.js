const { MongoClient } = require('mongodb');
//mongodb://localhost:27017/when2meet
const connectDB = async () => {
  try {
    const client = new MongoClient('mongodb://localhost:27017/when2meet');
    await client.connect();
    const db = client.db('when2meet');
    
    // Create TTL index
    await db.collection('events').createIndex(
      { "createdAt": 1 }, 
      { expireAfterSeconds: 7776000 }
    );
    
    return db;
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
