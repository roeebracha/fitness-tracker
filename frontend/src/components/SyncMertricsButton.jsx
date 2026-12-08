import { api } from "@/api/client"
import {Button} from "@/components/ui/button"
import { RefreshCcw } from "lucide-react"
import {useState} from "react"
import { toast } from "react-toastify"


export default  function SyncMertrics() {
    const [syncing, setSyncing] = useState (false);


    async function sync(){
        setSyncing(true);
    try {
        const {data} = await api.get("/workouts/daily");
        console.log(data.days);
        if (data.errors?.length) {
            toast.warning(`Synced ${data.days} days, ${data.errors.length} source(s) failed`);
        } else {
            toast.success(`Synced ${data.days} days of metrics`);
        }
    } catch (error){
        toast.error(error.response?.data?.message ?? "Sync failed");
} finally {
    setSyncing(false);
}

}
return <Button variant="outline" onClick={sync} disabled={syncing}>
  <RefreshCcw className={syncing ? "animate-spin" : ""} />
  {syncing ? "syncing..." : "Sync metrics"}
  </Button>

}
