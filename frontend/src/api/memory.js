import { api } from "./client";

export async function fetchMemories() {
  const response = await api.get("/coach/memory");
  return response.data.memories;
}

export async function deleteMemory(id) {
  const response = await api.delete(`/coach/memory/${id}`);
  return response.data.id;
}
