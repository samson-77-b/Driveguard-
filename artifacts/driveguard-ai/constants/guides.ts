export interface GuideStep {
  step: number;
  title: string;
  description: string;
}

export interface EmergencyGuide {
  id: string;
  title: string;
  icon: string;
  iconFamily: "MaterialCommunityIcons" | "Ionicons" | "FontAwesome5";
  severity: "critical" | "high" | "moderate";
  category: string;
  summary: string;
  steps: GuideStep[];
  voiceText: string;
}

export const GUIDES: EmergencyGuide[] = [
  {
    id: "cpr",
    title: "CPR",
    icon: "heart-pulse",
    iconFamily: "MaterialCommunityIcons",
    severity: "critical",
    category: "Cardiac",
    summary: "Cardiopulmonary resuscitation for cardiac arrest",
    steps: [
      { step: 1, title: "Ensure Safety", description: "Check the scene is safe. Tap shoulders and shout 'Are you OK?' to check responsiveness." },
      { step: 2, title: "Call for Help", description: "Call emergency services (112) immediately or ask bystander to call." },
      { step: 3, title: "Position", description: "Lay person on their back on a firm, flat surface. Kneel beside them." },
      { step: 4, title: "Chest Compressions", description: "Place heel of hand on center of chest. Press down 5-6 cm at 100-120 compressions per minute. Allow full chest recoil." },
      { step: 5, title: "Rescue Breaths", description: "Tilt head back, lift chin. Pinch nose shut, cover mouth, give 2 breaths for 1 second each." },
      { step: 6, title: "Continue", description: "Repeat 30 compressions and 2 breaths. Continue until help arrives or person recovers." },
    ],
    voiceText: "Start CPR. Place heel of hand on center of chest. Push down 5 centimeters, 100 times per minute. After 30 compressions, give 2 rescue breaths. Continue until help arrives.",
  },
  {
    id: "bleeding",
    title: "Heavy Bleeding",
    icon: "bandage",
    iconFamily: "FontAwesome5",
    severity: "critical",
    category: "Trauma",
    summary: "Control severe bleeding and prevent shock",
    steps: [
      { step: 1, title: "Apply Pressure", description: "Press firmly on the wound with a clean cloth or bandage. Maintain continuous pressure." },
      { step: 2, title: "Do Not Remove", description: "Do not remove the cloth even if soaked. Add more material on top." },
      { step: 3, title: "Elevate", description: "Raise the injured limb above heart level if possible and no fracture is suspected." },
      { step: 4, title: "Tourniquet", description: "For limb bleeding that won't stop: apply tourniquet 5-8 cm above wound. Tighten until bleeding stops. Note the time." },
      { step: 5, title: "Prevent Shock", description: "Keep person warm and calm. Lay them down with legs elevated if possible." },
      { step: 6, title: "Get Help", description: "Call 112 immediately. Monitor for signs of shock: pale skin, rapid breathing, confusion." },
    ],
    voiceText: "Control the bleeding. Apply firm pressure to the wound with a clean cloth. Do not remove it. Elevate the limb if possible. Call emergency services immediately.",
  },
  {
    id: "fracture",
    title: "Fractures",
    icon: "bone",
    iconFamily: "FontAwesome5",
    severity: "high",
    category: "Trauma",
    summary: "Immobilize and stabilize broken bones",
    steps: [
      { step: 1, title: "Do Not Move", description: "Do not attempt to straighten the bone. Immobilize in position found." },
      { step: 2, title: "Stabilize", description: "Support limb above and below the injury with your hands." },
      { step: 3, title: "Splint", description: "Use rigid material (board, rolled magazine) padded with cloth to splint the limb in current position." },
      { step: 4, title: "Check Circulation", description: "Check pulse, sensation, and movement below fracture. Report changes to emergency services." },
      { step: 5, title: "Apply Ice", description: "Apply ice wrapped in cloth to reduce swelling. Never place ice directly on skin." },
      { step: 6, title: "Seek Help", description: "Call 112 for severe fractures. Keep person still and calm until help arrives." },
    ],
    voiceText: "Do not move the injured limb. Stabilize it in current position using a splint. Apply ice wrapped in cloth to reduce swelling. Call emergency services.",
  },
  {
    id: "vehicle-fire",
    title: "Vehicle Fire",
    icon: "fire",
    iconFamily: "MaterialCommunityIcons",
    severity: "critical",
    category: "Fire",
    summary: "Escape burning vehicle and assist others",
    steps: [
      { step: 1, title: "Stay Calm", description: "Don't panic. Turn off the engine immediately." },
      { step: 2, title: "Unbuckle & Exit", description: "Unbuckle seatbelt. Open door or break window if needed. Exit quickly." },
      { step: 3, title: "Move Away", description: "Move at least 50 meters from the vehicle immediately. Fuel tank can explode." },
      { step: 4, title: "Help Others", description: "Help passengers exit. Do not re-enter a burning vehicle." },
      { step: 5, title: "Call 101/112", description: "Call fire services (101) and emergency services (112) immediately." },
      { step: 6, title: "Small Fires Only", description: "Use fire extinguisher only for very small engine fires. Never fight large fires." },
    ],
    voiceText: "Exit the vehicle immediately. Move at least 50 meters away from the vehicle. Call fire services at 101 and emergency services at 112. Do not re-enter the burning vehicle.",
  },
  {
    id: "cardiac-arrest",
    title: "Cardiac Arrest",
    icon: "heart-broken",
    iconFamily: "FontAwesome5",
    severity: "critical",
    category: "Cardiac",
    summary: "Respond to sudden cardiac arrest",
    steps: [
      { step: 1, title: "Check Response", description: "Tap shoulders, shout 'Can you hear me?' If no response, check breathing." },
      { step: 2, title: "Call 112", description: "Call emergency services immediately. Ask for AED if available." },
      { step: 3, title: "Start CPR", description: "Begin 30 chest compressions followed by 2 rescue breaths immediately." },
      { step: 4, title: "Use AED", description: "If AED available, turn it on and follow audio instructions. Do not stop CPR until AED is ready." },
      { step: 5, title: "AED Shock", description: "Clear the area before delivering shock. Immediately resume CPR after shock." },
      { step: 6, title: "Continue", description: "Do not stop until emergency services arrive or person shows signs of life." },
    ],
    voiceText: "Cardiac arrest detected. Call 112 immediately. Begin CPR with 30 chest compressions and 2 rescue breaths. Use AED if available. Do not stop until help arrives.",
  },
  {
    id: "burns",
    title: "Burns",
    icon: "thermometer-alert",
    iconFamily: "MaterialCommunityIcons",
    severity: "high",
    category: "Trauma",
    summary: "Treat thermal, chemical, or electrical burns",
    steps: [
      { step: 1, title: "Stop the Burning", description: "Remove from heat source. Remove clothing and jewelry near burn (unless stuck to skin)." },
      { step: 2, title: "Cool the Burn", description: "Run cool (not cold) water over burn for 20 minutes. Do not use ice or butter." },
      { step: 3, title: "Cover", description: "Cover with sterile non-fluffy dressing or cling film. Do not use cotton wool." },
      { step: 4, title: "Do Not Burst Blisters", description: "Leave blisters intact. Do not apply creams, toothpaste, or oils." },
      { step: 5, title: "Pain Relief", description: "Give paracetamol or ibuprofen if available and conscious." },
      { step: 6, title: "Seek Help", description: "For burns larger than palm size, face, hands, or electrical burns — call 112 immediately." },
    ],
    voiceText: "Cool the burn under running water for 20 minutes. Do not use ice. Cover with a clean dressing. Do not burst blisters. Seek medical help for severe burns.",
  },
  {
    id: "drowning",
    title: "Drowning",
    icon: "waves",
    iconFamily: "MaterialCommunityIcons",
    severity: "critical",
    category: "Emergency",
    summary: "Rescue and revive a drowning victim",
    steps: [
      { step: 1, title: "Call for Help", description: "Call 112 immediately. Do not enter water unless trained. Throw rope or flotation device." },
      { step: 2, title: "Remove from Water", description: "Safely remove person from water. Protect spine if diving injury is suspected." },
      { step: 3, title: "Check Breathing", description: "Check if breathing normally. If unconscious and not breathing, begin CPR immediately." },
      { step: 4, title: "Start CPR", description: "Give 5 initial rescue breaths then begin 30:2 CPR cycle." },
      { step: 5, title: "Recovery Position", description: "If breathing, place in recovery position (on side) to prevent choking." },
      { step: 6, title: "Keep Warm", description: "Dry and warm the person. All drowning victims need medical evaluation." },
    ],
    voiceText: "Get the person out of water safely. Check if they are breathing. If not breathing, start CPR immediately with 5 initial rescue breaths. Call 112. Keep them warm.",
  },
  {
    id: "electric-shock",
    title: "Electric Shock",
    icon: "lightning-bolt",
    iconFamily: "MaterialCommunityIcons",
    severity: "critical",
    category: "Emergency",
    summary: "Safely assist electric shock victims",
    steps: [
      { step: 1, title: "Do Not Touch", description: "Never touch person if they are still in contact with electricity. You could be electrocuted too." },
      { step: 2, title: "Cut Power", description: "Switch off power at main switch. If impossible, push person away with dry non-conductive material." },
      { step: 3, title: "Call 112", description: "Call emergency services immediately. All electric shock victims need medical evaluation." },
      { step: 4, title: "Check & CPR", description: "Once safe, check breathing and pulse. Begin CPR if not breathing." },
      { step: 5, title: "Treat Burns", description: "Cool electrical burns with running water. Cover with sterile dressing." },
      { step: 6, title: "Treat for Shock", description: "Lay person down, elevate legs, keep warm. Monitor until help arrives." },
    ],
    voiceText: "Do not touch the victim if power is still on. Switch off power first. Call 112 immediately. Once safe, check breathing and begin CPR if needed. Treat burns with cool water.",
  },
];

export function getGuideById(id: string): EmergencyGuide | undefined {
  return GUIDES.find(g => g.id === id);
}
