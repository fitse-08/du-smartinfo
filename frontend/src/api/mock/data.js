export const UNITS = [
  {
    id: "registrar", name: "Office of the Registrar", type: "office", college: "",
    aliases: ["registrar", "registration", "transcript", "admission", "calendar"],
    contact: { place: "Administration Building, Room 12", phone: "+251 00 000 0001", email: "registrar@example.edu" },
  },
  {
    id: "cafe", name: "Student Cafeteria", type: "office", college: "",
    aliases: ["cafeteria", "menu", "lunch", "food"],
    contact: { place: "Student Center, ground floor", phone: "+251 00 000 0002", email: "cafeteria@example.edu" },
  },
  {
    id: "cs", name: "Department of Computer Science", type: "department",
    college: "College of Engineering and Technology",
    aliases: ["cs", "computing", "software", "programming"],
    contact: { place: "Computing Block, Room 3", phone: "+251 00 000 0003", email: "cs@example.edu" },
  },
  {
    id: "civil", name: "Department of Civil Engineering", type: "department",
    college: "College of Engineering and Technology",
    aliases: ["civil", "construction"],
    contact: { place: "Engineering Block, Room 8", phone: "+251 00 000 0004", email: "civil@example.edu" },
  },
  {
    id: "acf", name: "Department of Accounting and Finance", type: "department",
    college: "College of Business and Economics",
    aliases: ["accounting", "finance", "business"],
    contact: { place: "Business Building, Room 5", phone: "+251 00 000 0005", email: "acf@example.edu" },
  },
  {
    id: "nursing", name: "Department of Nursing", type: "department",
    college: "College of Medicine and Health Sciences",
    aliases: ["nursing", "health", "medicine"],
    contact: { place: "Health Sciences Block, Room 2", phone: "+251 00 000 0006", email: "nursing@example.edu" },
  },
];

export const USERS = [
  { username: "registrar", password: "demo1234", name: "Registrar administrator", role: "dept", unit: "registrar" },
  { username: "cs", password: "demo1234", name: "Computer Science administrator", role: "dept", unit: "cs" },
  { username: "cafe", password: "demo1234", name: "Cafeteria administrator", role: "dept", unit: "cafe" },
  { username: "admin", password: "demo1234", name: "System administrator", role: "admin", unit: "" },
];

// Sample data only. Nothing here is official university information.
export const ITEMS = [
  { id: 1, unit: "registrar", kind: "info", title: "Transcript request procedure", body: "Request a transcript at the Registrar's office with your student ID and the request form.", status: "approved", date: "20 Nov 2026" },
  { id: 2, unit: "registrar", kind: "news", title: "Registration week opens on 9 February", body: "Students can register for semester two from 9 to 13 February.", status: "approved", date: "29 Nov 2026" },
  { id: 3, unit: "cs", kind: "event", title: "Final project induction day", body: "Date: 15 December, 9:00, Computing Block hall.", status: "approved", date: "25 Nov 2026" },
  { id: 4, unit: "cafe", kind: "news", title: "Evening meals served until 20:00", body: "The cafeteria extends evening service during examination weeks.", status: "approved", date: "27 Nov 2026" },
  { id: 5, unit: "registrar", kind: "info", title: "Academic calendar 2026/27", body: "Semester one runs from September to January.", status: "pending", date: "1 Dec 2026" },
  { id: 6, unit: "acf", kind: "news", title: "Guest lecture on financial reporting", body: "A guest lecture is open to all second-year students on Friday.", status: "approved", date: "28 Nov 2026" },
  { id: 7, unit: "nursing", kind: "info", title: "Clinical placement guidelines", body: "Placement groups and schedules are posted at the department office.", status: "approved", date: "26 Nov 2026" },
  { id: 8, unit: "civil", kind: "news", title: "New surveying equipment arrives", body: "The department receives new equipment for practical sessions.", status: "pending", date: "1 Dec 2026" },
];