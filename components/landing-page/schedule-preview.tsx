import { CycleWorksLogo } from "@/components/cycle-works-logo";
import {
  Bike,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  Link2,
  PanelRightClose,
  Plus,
  Search,
  Store,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";

const mechanics = [
  {
    name: "Alex Morgan",
    initials: "AM",
    specialty: "Service technician",
    tone: "teal",
  },
  {
    name: "Jamie Chen",
    initials: "JC",
    specialty: "Wheel specialist",
    tone: "gold",
  },
  {
    name: "Sam Rivera",
    initials: "SR",
    specialty: "Suspension specialist",
    tone: "coral",
  },
  {
    name: "Taylor Brooks",
    initials: "TB",
    specialty: "Service technician",
    tone: "slate",
  },
];

// Illustrative data only; this preview never reads from or writes to a shop.
const jobs = [
  {
    mechanic: 0,
    start: 0,
    duration: 1.5,
    customer: "Oliver James",
    bike: "Trek Domane SL 5",
    service: "Annual tune-up",
    status: "Appointment",
  },
  {
    mechanic: 0,
    start: 2,
    duration: 1,
    customer: "Emma Wilson",
    bike: "Specialized Sirrus X",
    service: "Brake bleed + pads",
    status: "TODAY'S REPAIRS",
  },
  {
    mechanic: 0,
    start: 3.5,
    duration: 1.5,
    customer: "Lucas Martin",
    bike: "Giant Defy Advanced",
    service: "Drivetrain overhaul",
    status: "Open",
  },
  {
    mechanic: 0,
    start: 5.5,
    duration: 1,
    customer: "Maya Patel",
    bike: "Kona Dew Plus",
    service: "Commuter tune-up",
    status: "Appointment",
  },
  {
    mechanic: 1,
    start: 0.5,
    duration: 1,
    customer: "Sophie Lee",
    bike: "Cannondale Topstone",
    service: "Rear wheel true",
    status: "TODAY'S REPAIRS",
  },
  {
    mechanic: 1,
    start: 2,
    duration: 1.5,
    customer: "Noah Brown",
    bike: "Trek Checkpoint ALR",
    service: "Wheel build",
    status: "Open",
  },
  {
    mechanic: 1,
    start: 4,
    duration: 1,
    customer: "Isla Thompson",
    bike: "Brompton C Line",
    service: "Hub service",
    status: "Appointment",
  },
  {
    mechanic: 1,
    start: 5.5,
    duration: 1,
    customer: "Ethan Davis",
    bike: "Surly Straggler",
    service: "Tubeless setup",
    status: "TODAY'S REPAIRS",
  },
  {
    mechanic: 2,
    start: 0,
    duration: 2,
    customer: "Liam Anderson",
    bike: "Santa Cruz Tallboy",
    service: "Fork + shock service",
    status: "Appointment",
  },
  {
    mechanic: 2,
    start: 2.5,
    duration: 1.5,
    customer: "Ava Robinson",
    bike: "Rocky Mountain Instinct",
    service: "Pivot bearing service",
    status: "Open",
  },
  {
    mechanic: 2,
    start: 4.5,
    duration: 1,
    customer: "Leo Nguyen",
    bike: "Specialized Stumpjumper",
    service: "Suspension assessment",
    status: "Assessment",
  },
  {
    mechanic: 2,
    start: 6,
    duration: 1,
    customer: "Zoe Campbell",
    bike: "Giant Trance X",
    service: "Dropper post service",
    status: "TODAY'S REPAIRS",
  },
  {
    mechanic: 3,
    start: 0,
    duration: 1,
    customer: "Grace Miller",
    bike: "Cannondale Quick",
    service: "Safety inspection",
    status: "Assessment",
  },
  {
    mechanic: 3,
    start: 1.5,
    duration: 1.5,
    customer: "Henry Clark",
    bike: "Trek FX Sport",
    service: "Complete tune-up",
    status: "Appointment",
  },
  {
    mechanic: 3,
    start: 3.5,
    duration: 1,
    customer: "Ella Walker",
    bike: "Norco Indie",
    service: "Shifting adjustment",
    status: "TODAY'S REPAIRS",
  },
  {
    mechanic: 3,
    start: 5,
    duration: 1.5,
    customer: "Arjun Shah",
    bike: "Specialized Diverge",
    service: "New bike assembly",
    status: "Assemble For Sale",
  },
];
const categories = [
  { name: "Appointment", count: 6 },
  { name: "Assessment", count: 3 },
  { name: "TODAY'S REPAIRS", count: 8 },
  { name: "Open", count: 5 },
  { name: "Assemble For Sale", count: 2 },
  { name: "WFP", count: 4 },
  { name: "Waiting", count: 3 },
  { name: "Estimate", count: 2 },
];
const waitingJobs = [
  {
    customer: "Chloe Bennett",
    bike: "Trek Emonda SL 6",
    service: "Annual service",
    duration: "1h 30m",
  },
  {
    customer: "Jack Williams",
    bike: "Kona Rove DL",
    service: "Brake service",
    duration: "1h",
  },
  {
    customer: "Amelia Scott",
    bike: "Giant Escape 2",
    service: "Tune-up + chain",
    duration: "1h 30m",
  },
];

export function SchedulePreview() {
  return (
    <div
      className="schedule-preview"
      role="img"
      aria-label="Illustrative Cycle Works workspace: four mechanics, sixteen scheduled repairs, and work orders grouped into eight categories. Example data."
    >
      <div className="preview-canvas" aria-hidden="true">
        <div className="flex h-[4.6em] items-center gap-[2em] border-b px-[1.8em] text-[1.05em]">
          <CycleWorksLogo markOnly className="text-[1em]" />
          <span className="flex items-center gap-[0.65em] font-semibold [&>svg:first-child]:size-[1.6em]">
            <Store /> Riverside Cycle Co. <ChevronDown />
          </span>
          <span className="rounded-[0.4em] bg-muted px-[0.9em] py-[0.5em] font-semibold">
            Calendar
          </span>
          <span>Members</span>
          <span>Integrations</span>
          <span className="ml-auto grid size-[2.5em] place-items-center rounded-full bg-secondary font-semibold">
            AM
          </span>
        </div>
        <div className="grid grid-cols-[1fr_24%] bg-muted/50">
          <div className="min-w-0 p-[1.7em]">
            <div className="mb-[1.7em] flex items-center gap-[0.6em] [&>strong]:mr-[0.6em] [&>strong]:text-[1.45em]">
              <strong>SCHEDULE</strong>
              <span className="preview-control">
                <ChevronLeft />
              </span>
              <span className="preview-control">
                <CalendarDays /> Tuesday, November 17, 2026
              </span>
              <span className="preview-control">
                <ChevronRight />
              </span>
              <span className="preview-control preview-mechanics">
                <Users /> Mechanics <span>4</span>
              </span>
            </div>
            <div className="overflow-hidden rounded-[0.6em] border bg-card">
              <div className="grid grid-cols-[4.1em_repeat(4,minmax(0,1fr))] border-b bg-muted/50">
                <span className="grid place-items-center text-[0.85em] text-muted-foreground">
                  TIME
                </span>
                {mechanics.map((m) => (
                  <div className="preview-mechanic" key={m.name}>
                    <span className={`preview-avatar preview-tone-${m.tone}`}>
                      {m.initials}
                    </span>
                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.specialty}</small>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid h-[43.4em] grid-cols-[4.1em_repeat(4,minmax(0,1fr))]">
                <div className="preview-times">
                  {Array.from({ length: 14 }, (_, i) => (
                    <span
                      key={i}
                    >{`${String(9 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`}</span>
                  ))}
                </div>
                {mechanics.map((m, index) => (
                  <div className="preview-day" key={m.name}>
                    {jobs
                      .filter((j) => j.mechanic === index)
                      .map((j) => (
                        <div
                          key={j.customer}
                          className={`preview-job preview-tone-${m.tone}`}
                          style={{
                            top: `${(j.start / 7) * 100}%`,
                            height: `${(j.duration / 7) * 100}%`,
                          }}
                        >
                          <div className="preview-job-heading">
                            <UserRound />
                            <strong>{j.customer}</strong>
                            <span className="preview-status">{j.status}</span>
                            <span className="preview-job-actions">
                              <Eye />
                              <Link2 />
                            </span>
                          </div>
                          <div className="preview-job-line">
                            <Bike />
                            <span>{j.bike}</span>
                          </div>
                          <div className="preview-job-line">
                            <Wrench />
                            <span>{j.service}</span>
                            <span className="preview-job-duration">
                              <Clock3 />
                              {j.duration === 1
                                ? "1h"
                                : j.duration === 2
                                  ? "2h"
                                  : "1h 30m"}
                            </span>
                          </div>
                          <div className="preview-resize" />
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <aside className="border-l bg-card px-[1.2em] py-[1.5em]">
            <div className="flex items-center justify-between text-[1.25em]">
              <strong>Work Orders</strong>
              <PanelRightClose />
            </div>
            <div className="mt-[1.1em] flex items-center gap-[0.5em] text-[0.86em]">
              <span className="preview-date-arrow">
                <ChevronLeft />
              </span>
              <span className="preview-date-field">
                <CalendarDays />
                <span>Tue, Nov 17, 2026</span>
              </span>
              <span className="preview-date-arrow">
                <ChevronRight />
              </span>
            </div>
            <div className="preview-search">
              <Search />
              Search work orders...
            </div>
            <div className="preview-category">
              <ChevronDown />
              <strong>Appointment</strong>
              <span>6</span>
            </div>
            <div className="py-[0.7em]">
              {waitingJobs.map((j) => (
                <div
                  className="mb-[0.6em] rounded-[0.5em] border p-[0.75em]"
                  key={j.customer}
                >
                  <div className="preview-job-heading">
                    <UserRound />
                    <strong>{j.customer}</strong>
                    <span className="preview-job-actions">
                      <Eye />
                      <Link2 />
                    </span>
                  </div>
                  <div className="preview-job-line">
                    <Bike />
                    <span>{j.bike}</span>
                  </div>
                  <div className="preview-job-line">
                    <Wrench />
                    <span>{j.service}</span>
                    <span className="ml-auto shrink-0">{j.duration}</span>
                  </div>
                </div>
              ))}
              <span className="block p-[0.3em] text-center text-[0.75em] text-muted-foreground">
                + 3 more appointments
              </span>
            </div>
            {categories.slice(1).map((c) => (
              <div className="preview-category" key={c.name}>
                <ChevronRight />
                <strong>{c.name}</strong>
                <span>{c.count}</span>
              </div>
            ))}
            <div className="mt-[1.3em] flex items-center gap-[0.5em] text-[0.75em] text-muted-foreground">
              <Plus /> Drag a work order onto the calendar
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
