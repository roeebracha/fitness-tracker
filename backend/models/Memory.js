const mongoose = require("mongoose");

const memorySchema = new mongoose.Schema({
        user:{type: mongoose.Schema.Types.ObjectId, ref: "User", required: true},
        category: {
            type:String,
            enum: ["goal", "injury", "preference","other"],
            default: "other",
        },
        fact:{type: String, required:true, trim:true, maxlength:300},
}, {timestamps: true},
);
  
memorySchema.index({user: 1});

module.exports = mongoose.model("Memory", memorySchema);
