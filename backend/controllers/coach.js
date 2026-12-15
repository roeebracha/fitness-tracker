const {run, user, assistant} = require("@openai/agents");
const { coachAgent } = require("../agents/coachAgent");

exports.chat = async (req, res) =>{
    const {messages} =  req.body;

    if(!Array.isArray(messages)||messages.length === 0){
        return res.status(400).json({error:"messages are required"});
    }

    const input = messages.map((m) =>
        m.role ==="user" ? user(m.context) : assistant(m.context),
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
};