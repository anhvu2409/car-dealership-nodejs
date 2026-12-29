const MyConstants = require('./utils/MyConstants');
const app = require('./app');
const database = require('./utils/MongooseUtil');
database.connection.asPromise().then(async () => {
    // Accept requests only after the VIN and booking constraints are ready.
    await Promise.all(Object.values(database.models).map(model => model.init()));
    app.listen(MyConstants.PORT, () => console.log('Server running on ' + MyConstants.PORT));
}).catch(async error => {
    console.error('Database startup failed',error.name,error.code);
    await database.disconnect();
    process.exitCode = 1;
});
