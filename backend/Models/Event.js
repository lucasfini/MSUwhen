const getCollection = (db) => db.collection('events');

const Event = {
  find: async (db) => {
    return await getCollection(db).find().toArray();
  },
  
  findById: async (db, id) => {
    return await getCollection(db).findOne({ _id: id });
  },
  
  create: async (db, eventData) => {
    eventData.createdAt = new Date();
    const result = await getCollection(db).insertOne(eventData);
    return result.insertedId;
  },
  
  findByIdAndUpdate: async (db, id, update) => {
    return await getCollection(db).findOneAndUpdate(
      { _id: id },
      { $set: update },
      { returnDocument: 'after' }
    );
  }
};

module.exports = Event;