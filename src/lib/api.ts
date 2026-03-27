// src/lib/api.ts — API service for backend communication

const API_BASE = "/api"; // Vite proxy routes this to http://localhost:3001

export interface BookingData {
  treatment: string;
  date: string;
  name: string;
  phone: string;
  email: string;
}

export interface BookingResponse {
  success: boolean;
  message: string;
  slack: "sent" | "skipped";
  calendly: "created" | "skipped";
  schedulingUrl?: string;
}

export async function submitBooking(data: BookingData): Promise<BookingResponse> {
  try {
    const response = await fetch(`${API_BASE}/book`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Booking submission failed:", error);
    throw error;
  }
}

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();
    return data.status === "ok";
  } catch {
    return false;
  }
}
