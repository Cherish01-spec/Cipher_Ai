const occasions = {
  lunar: ["Happy Lunar New Year!", "What would you like to begin this year?"],
  easter: ["Happy Easter!", "What new idea is taking shape?"],
  newYear: ["Happy New Year!", "What would you like to do first this year?"],
  republic: ["Happy Republic Day!", "What would you like to explore today?"],
  valentine: [
    "Happy Valentine's Day!",
    "Who would you like to write to today?",
  ],
  holi: ["Happy Holi!", "What could use a splash of color today?"],
  eid: ["Eid Mubarak!", "Would you like to write a greeting for someone?"],
  independence: [
    "Happy Independence Day!",
    "What would you like to discover today?",
  ],
  halloween: ["Happy Halloween!", "Up for a spooky story?"],
  diwali: ["Happy Diwali!", "Who would you like to send a Diwali wish to?"],
  christmas: ["Merry Christmas!", "Need a hand with a holiday message?"],
};

export function greeting(hour, event) {
  if (Object.hasOwn(occasions, event)) return occasions[event];
  if (!Number.isInteger(hour) || hour < 0 || hour > 23)
    return ["Welcome", "What’s on your mind?"];
  if (hour < 5) return ["Still up?", "Let’s make this quiet time count."];
  if (hour < 8) return ["Good morning", "What would you like to tackle first?"];
  if (hour < 12) return ["Good morning", "What’s on your mind today?"];
  if (hour < 17) return ["Good afternoon", "What are we working on?"];
  if (hour < 22) return ["Good evening", "What would you like to explore?"];
  return ["Hello, night owl", "One more question before you call it a night?"];
}
