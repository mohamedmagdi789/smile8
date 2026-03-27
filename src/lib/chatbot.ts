import type { BookingData } from "./api";

export interface Message {
  id: string;
  role: "bot" | "user";
  text: string;
}

export interface BookingState {
  step: "idle" | "treatment" | "date" | "name" | "phone" | "email" | "confirm";
  treatment?: string;
  date?: string;
  name?: string;
  phone?: string;
  email?: string;
}

/**
 * 🦷 FAQ / TRAINING DATA
 */
const SERVICES = [
  { name: "Teeth Cleaning", price: "€50–€80", keywords: ["cleaning", "scaling", "polish"] },
  { name: "Teeth Whitening", price: "€100–€200", keywords: ["whitening", "bleach", "white teeth"] },
  { name: "Braces", price: "€500–€2000", keywords: ["braces", "orthodontics"] },
  { name: "Dental Implants", price: "from €1000", keywords: ["implants", "implant", "tooth replacement"] },
];

const INITIAL_MESSAGE = `Hi there! 👋  
Welcome to **Smile Dental Clinic**! I'm your virtual assistant 🤖  

I can help you with:  
🦷 Booking appointments  
💰 Service info & pricing  
⏰ Clinic hours  

How can I help you today? 😃`;

const FALLBACK =
  "I'm sorry, I can only provide information related to our dental services. Can I help you with booking or service info?";

export function getInitialMessage(): Message {
  return { id: "init", role: "bot", text: INITIAL_MESSAGE };
}

/**
 * 🧠 SMART INTENT UNDERSTANDING (NLP LAYER)
 */
export function processMessage(
  input: string,
  booking: BookingState
): { reply: string; booking: BookingState; bookingData?: BookingData } {
  const lower = input.toLowerCase().trim();

  // 1. Handle active booking flow
  if (booking.step !== "idle") {
    return handleBookingStep(input, booking);
  }

  // 2. Extract Service & Date (Smart Intent)
  const detectedService = SERVICES.find(s => 
    s.keywords.some(k => lower.includes(k)) || lower.includes(s.name.toLowerCase())
  );
  
  // Basic date detection (e.g., "Monday", "at 2pm", "next week", "tomorrow")
  const hasDateMention = /(monday|tuesday|wednesday|thursday|friday|tomorrow|next|at \d|pm|am)/i.test(lower);

  // 3. APPLY BEHAVIOR RULES
  
  // Rule 2 & 5: Service + Date/Time (Priority: Booking)
  if (detectedService && hasDateMention) {
    return {
      reply: `${detectedService.name} costs between ${detectedService.price}. I can book that for you! 📅\n\nI've noted the preference: **${input}**.\n\nCould I have your **full name**, please?`,
      booking: { ...booking, step: "name", treatment: detectedService.name, date: input },
    };
  }

  // Rule 1: Service ONLY
  if (detectedService && matchesAny(lower, ["want", "need", "get", "book", "appointment", "schedule"])) {
    return {
      reply: `${detectedService.name} costs between ${detectedService.price}. Would you like to book an appointment for this? 😊`,
      booking: { ...booking, step: "date", treatment: detectedService.name },
    };
  }

  // Rule 3: Price Inquiry
  if (matchesAny(lower, ["price", "cost", "how much", "fee"]) || (detectedService && lower.includes("price"))) {
    if (detectedService) {
      return {
        reply: `**${detectedService.name}** costs between ${detectedService.price} depending on your needs. Would you like to book a consultation? 🦷`,
        booking,
      };
    }
    const list = SERVICES.map((s) => `• **${s.name}**: ${s.price}`).join("\n");
    return {
      reply: `Here are our service prices:\n\n${list}\n\nWould you like to book an appointment? 🦷`,
      booking,
    };
  }

  // Intent: Direct Booking
  if (matchesAny(lower, ["book", "appointment", "schedule", "reserve"])) {
    return {
      reply: "Great, let's book an appointment! 📅\n\nWhich service are you interested in?\n\n1. Teeth Cleaning\n2. Teeth Whitening\n3. Braces\n4. Dental Implants",
      booking: { ...booking, step: "treatment" },
    };
  }

  // Intent: Services / General Info
  if (matchesAny(lower, ["service", "treatment", "offer", "what do you"])) {
    const list = SERVICES.map((s) => `• **${s.name}**`).join("\n");
    return {
      reply: `We offer the following professional services:\n\n${list}\n\nAsk me about prices or click "Book Appointment" to start! 😊`,
      booking,
    };
  }

  // Intent: Working Hours
  if (matchesAny(lower, ["hour", "open", "when", "time", "schedule", "working"])) {
    return {
      reply: "🕘 **Working Hours**:\n• Monday – Friday: 9:00 AM – 6:00 PM\n• Weekends: Closed\n\nWould you like to book an appointment during these hours? 😊",
      booking,
    };
  }

  // Intent: Contact
  if (matchesAny(lower, ["contact", "phone", "email", "call", "reach"])) {
    return {
      reply: "📞 **Contact Us**:\n• Phone: +353 XXXXXXXX\n• Email: info@smiledental.ie\n\nHow else can I help you? 😊",
      booking,
    };
  }

  // Intent: Greetings
  if (matchesAny(lower, ["hello", "hi", "hey", "good morning", "good afternoon"])) {
    return {
      reply: "Hello! 😊 Welcome to Smile Dental Clinic! I'm here to help you with **services**, **prices**, **working hours**, or **booking an appointment**.\n\nWhat can I do for you today?",
      booking,
    };
  }

  return { reply: FALLBACK, booking };
}

/**
 * 📑 BOOKING FLOW HANDLER
 */
function handleBookingStep(
  input: string,
  booking: BookingState
): { reply: string; booking: BookingState; bookingData?: BookingData } {
  const trimmed = input.trim();

  switch (booking.step) {
    case "treatment": {
      const lower = trimmed.toLowerCase();
      const detected = SERVICES.find(s => 
        s.keywords.some(k => lower.includes(k)) || 
        lower.includes(s.name.toLowerCase()) ||
        lower === (SERVICES.indexOf(s) + 1).toString()
      );

      if (!detected) {
        return {
          reply: "Please select a service from the list:\n1. Teeth Cleaning\n2. Teeth Whitening\n3. Braces\n4. Dental Implants",
          booking,
        };
      }
      return {
        reply: `Excellent choice – **${detected.name}**! 🦷\n\nWhen would you like to come in? (Mon–Fri, 9 AM – 6 PM).`,
        booking: { ...booking, step: "date", treatment: detected.name },
      };
    }
    case "date":
      return {
        reply: `📅 Got it – **${trimmed}**.\n\nCould I have your **full name**, please?`,
        booking: { ...booking, step: "name", date: trimmed },
      };
    case "name":
      return {
        reply: `Thank you, **${trimmed}**! 😊\n\nCould you share your **phone number** so we can confirm your appointment?`,
        booking: { ...booking, step: "phone", name: trimmed },
      };
    case "phone": {
      if (!/[\d\s+()-]{7,}/.test(trimmed)) {
        return { reply: "Please enter a valid phone number.", booking };
      }
      return {
        reply: `📱 Got it!\n\nLastly, could you share your **email address**?`,
        booking: { ...booking, step: "email", phone: trimmed },
      };
    }
    case "email": {
      if (!trimmed.includes("@")) {
        return { reply: "Please enter a valid email address.", booking };
      }
      const b = { ...booking, email: trimmed, step: "confirm" as const };
      
      return {
        reply: `Excellent! Your request is received. Our team will contact you shortly to confirm your appointment. 😊`,
        booking: { step: "idle" },
        bookingData: {
          treatment: b.treatment!,
          date: b.date!,
          name: b.name!,
          phone: b.phone!,
          email: b.email,
        },
      };
    }
    default:
      return { reply: "How can I help you?", booking: { step: "idle" } };
  }
}

function matchesAny(text: string, keywords: string[]): boolean {
  return keywords.some((k) => text.includes(k));
}
