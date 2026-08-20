const app = require("./src/app");
const config = require('./src/config/config')
const connectDB = require('./src/config/db');
const port = config.PORT;
connectDB()

app.listen(port, () => {
    console.log(`Server is running on port ${port}`)
});
