import { tokenStorage } from "../auth/tokenStorage";


export async function streamCoachReply(messages, onChunk){
    const response = await fetch(`${ import.meta.env.VITE_API_URL}/coach/chat`,{
        method: "POST",
        headers:{
            "Content-Type": "application/json",
        Authorization:`Bearer ${tokenStorage.get()}`
        },
        body:JSON.stringify({messages}),
    });
    if(!response.ok){
        const data = await response.json().catch(() => {});
        throw new Error(data.error || "something went wrong");
    }


    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while(true){
        const{done, value} = await reader.read();

        if(done){
            const tail = decoder.decode();
            if(tail) onChunk(tail);
            break;
        }
        onChunk(decoder.decode(value, { stream: true }));
    }
}


export async function sendCoachFeedback({ rating, answer, question }) {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/coach/feedback`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tokenStorage.get()}`,
        },
        body: JSON.stringify({ rating, answer, question }),
    });

    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not save your feedback");
    }

    return response.json();
}
