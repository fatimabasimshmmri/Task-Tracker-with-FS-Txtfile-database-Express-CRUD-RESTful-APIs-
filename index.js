const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session')
const operation_Routes = require('./routes/taskOps.js');
const app = express();

app.use(express.json());
app.use("/task", operation_Routes);

app.use("/customer/auth/*", function auth(req,res,next){
// authenication mechanism here
});
 
const PORT =5000;
app.listen(PORT,()=>console.log("Server is running"));