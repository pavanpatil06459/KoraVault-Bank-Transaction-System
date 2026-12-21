require("dotenv").config({
    path: require("path").join(__dirname, ".env")
})

const dns = require("dns")

dns.setServers(["1.1.1.1", "8.8.8.8"])

const app = require("./app")
const connectToDB = require("./config/db")

connectToDB()


app.listen(3000,() => {
    console.log("Server Is Running On port 3000");
    
})