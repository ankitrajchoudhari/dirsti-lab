// Error code -> bilingual message for students and instructors.
import {ApiError} from './api.js'
export function messageFor(e,L,seat){
 const c=e instanceof ApiError?e.code:'network',d=e?.data||{}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 return ({
  bad_code:L('That room code is not open. Check the 6 digits on the projector.','यह कक्षा कोड खुला नहीं है। प्रोजेक्टर पर लिखे 6 अंक दोबारा देखें।'),
  room_ended:L('This class has ended. Ask your instructor for the new room code.','यह कक्षा समाप्त हो चुकी है। शिक्षक से नया कोड लें।'),
  locked:L('Joining is paused by the instructor. Ask them to unlock, then try again.','शिक्षक ने प्रवेश रोका है। उनसे खोलने को कहें, फिर कोशिश करें।'),
  seat_taken:L(`Roll ${esc(seat?.tryRoll||'')} is already taken by “${d.hint||'?'}…”. If that is you, type your name exactly as before. If not, check your roll number.`,`रोल ${esc(seat?.tryRoll||'')} पर पहले से “${d.hint||'?'}…” बैठे हैं। अगर वह आप हैं तो वही नाम लिखें, वरना रोल नंबर जाँचें।`),
  bad_name:L('Enter your name (2 to 36 letters).','अपना नाम लिखें (2 से 36 अक्षर)।'),
  bad_roll:L('Roll number needs at least 3 characters: 1 or more digits and 2 or more letters (e.g. CS7, 21AB045).','रोल नंबर में कम से कम 3 अक्षर हों: 1 या ज़्यादा अंक और 2 या ज़्यादा अक्षर (जैसे CS7, 21AB045)।'),
  room_full:L('This class is full (80 seats). Ask your instructor.','कक्षा भर गई (80 सीटें)। शिक्षक से पूछें।'),
  slow_down:L(`Too many wrong attempts from this device. Wait ${d.wait>=120?Math.round(d.wait/60)+' minutes':'one minute'} and try again.`,'इस डिवाइस से बहुत गलत कोशिशें हुईं। एक मिनट रुककर फिर कोशिश करें।'),
  bad_pin:L('Incorrect instructor PIN.','शिक्षक पिन गलत है।'),
  host_expired:L('Your instructor session expired. Enter the PIN again.','शिक्षक सत्र समाप्त हुआ। पिन दोबारा डालें।'),
  seat_cleared:L('Your seat was cleared by the instructor. Join again to continue.','शिक्षक ने आपकी सीट खाली की है। दोबारा जुड़ें।'),
  offline:L('This device is offline. Reconnect to Wi-Fi — your work on screen is kept.','डिवाइस ऑफ़लाइन है। Wi-Fi जोड़ें — स्क्रीन का काम सुरक्षित है।'),
  server_config:L('The lab server rejected the request. Tell your instructor.','लैब सर्वर ने अनुरोध अस्वीकार किया। शिक्षक को बताएँ।'),
  pin_short:L('New PIN must have at least 6 characters.','नया पिन कम से कम 6 अक्षर का हो।')
 })[c]||L('Network is slow. We retried and could not reach the lab server. Tap again — nothing is lost.','नेटवर्क धीमा है। सर्वर तक नहीं पहुँच पाए। दोबारा दबाएँ — कुछ भी नहीं खोया।')
}
