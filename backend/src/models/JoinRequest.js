const mongoose = require("mongoose");
const schema = new mongoose.Schema({userId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},organizationId:{type:mongoose.Schema.Types.ObjectId,ref:"Organization",required:true},status:{type:String,enum:["Pending","Approved","Rejected"],default:"Pending"}}, {timestamps:true,collection:"join_requests"});
schema.index({userId:1},{unique:true,partialFilterExpression:{status:"Pending"}});
module.exports=mongoose.model("JoinRequest",schema);
