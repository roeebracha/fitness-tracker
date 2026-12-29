const mongoose = require('mongoose');
const Memory = require("../models/Memory");

exports.getMemory = async (req,res) =>{
    const memories = await Memory.find({ user: req.user._id})
    .select("category fact createdAt")
    .sort({createdAt:-1});

res.json({memories});
};

exports.deleteMemory = async (req, res) => {
    const {id} = req.params;

    if(!mongoose.isValidObjectId(id)){
        return res.status(400).json({error: "invalid memory id"});
    }

    try{
        // Scoped to the owner so one user can never delete another's memory.
        const deleted = await Memory.findOneAndDelete({
            _id: id,
            user: req.user._id,
        });

        if(!deleted){
            return res.status(404).json({error: "memory not found"});
        }

        res.json({id: deleted._id});
    } catch(error){
        console.error("Delete memory error: ", error.message);
        res.status(500).json({error: "Could not delete the memory"});
    }
};
