const {run, user, assistant} = require("@openai/agents");
const { coachAgent } = require("../agents/coachAgent");
const Feedback = require("../models/Feedback");

exports.chat = async (req, res) =>{
    const {messages} =  req.body;

    if(!Array.isArray(messages)||messages.length === 0){
        return res.status(400).json({error:"messages are required"});
    }

    const input = messages.map((m) =>
        m.role ==="user" ? user(m.content) : assistant(m.content),
    );

    try{
        const result = await run(coachAgent, input,{
        stream: true,
        context:{user: req.user},
        });

        res.setHeader("Content-Type", "text/plain; charset=utf-8");

        for await (const chunk of result.toTextStream()){
            res.write(chunk);
        }

        await result.completed;
        res.end();
    } catch(error){
        console.error("Coach error: ", error.message);
    }
    if(!res.setHeader){
        return res
        .status(500)
        .json({error: "The coach is unavailabale right now"});
    }
    res.end();
}

exports.feedback = async (req, res) => {
    const {rating, answer, question} = req.body;

    if(!["up","down"].includes(rating)){
        return res.status(400).json({error:"rating must be up or down"});
    }
    if(typeof answer !== "string" || !answer.trim()){
        return res.status(400).json({error:"answer is required"});
    }

    try{
        // One rating per answer: re-clicking the other thumb replaces it.
        const saved = await Feedback.findOneAndUpdate(
            {user: req.user._id, answer: answer.trim()},
            {rating, question: (question || "").trim()},
            {new: true, upsert: true, setDefaultsOnInsert: true},
        );
        res.status(201).json({id: saved._id, rating: saved.rating});
    } catch(error){
        console.error("Coach feedback error: ", error.message);
        res.status(500).json({error:"Could not save your feedback"});
    }
}
