import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarDays,
  MapPin,
  Bell,
  Users,
  Camera,
  ArrowRight,
  Clock3,
  CheckCircle2,
  Sparkles,
  Trophy,
  ChevronRight,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

type EventItem = {
  title: string;
  date: string;
  time: string;
  location: string;
  opponent?: string;
  notes?: string;
  leaveBy?: string;
  type?: "Game" | "Practice" | "Event";
};

type TeamPost = {
  team: string;
  title: string;
  caption: string;
  date: string;
};

const sampleInput = `Hi families,

Thursday April 2
Practice at 5:30 PM
Keene Field
Please arrive 15 minutes early.
Bring glove, helmet, and water.

Saturday April 4
Game vs Marshfield at 8:10 AM
Bog Ice Arena
Please arrive by 7:30 AM.
Snack duty: Emily

Reminder: uniforms required for Saturday.`;

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

function parseTimeToMinutes(time: string) {
  const match = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const meridian = match[3].toUpperCase();
  if (meridian === "PM" && hour !== 12) hour += 12;
  if (meridian === "AM" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

function minutesToTime(total: number) {
  const mins = ((total % (24 * 60)) + (24 * 60)) % (24 * 60);
  let hour = Math.floor(mins / 60);
  const minute = mins % 60;
  const meridian = hour >= 12 ? "PM" : "AM";
  hour = hour % 12;
  if (hour === 0) hour = 12;
  return `${hour}:${pad(minute)} ${meridian}`;
}

function deriveLeaveBy(time: string, notes?: string) {
  const eventMinutes = parseTimeToMinutes(time);
  if (eventMinutes === null) return "";

  const arrivalMatch = notes?.match(/arrive by\s+(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
  if (arrivalMatch) {
    const arrivalMins = parseTimeToMinutes(arrivalMatch[1]);
    if (arrivalMins !== null) return minutesToTime(arrivalMins - 25);
  }

  const earlyMatch = notes?.match(/arrive\s+(\d+)\s+minutes early/i);
  if (earlyMatch) {
    const early = parseInt(earlyMatch[1], 10);
    return minutesToTime(eventMinutes - early - 25);
  }

  return minutesToTime(eventMinutes - 30);
}

function simpleParse(text: string): EventItem[] {
  const normalized = text.replace(/\r/g, "");
  const blocks = normalized
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const events: EventItem[] = [];

  for (const block of blocks) {
    const dateMatch = block.match(
      /((?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+[A-Za-z]+\s+\d{1,2})/i,
    );
    const timeMatch = block.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
    const practiceMatch = block.match(/practice(?:\s+at)?/i);
    const gameMatch = block.match(/game(?:\s+vs\s+([A-Za-z0-9 .'-]+))?/i);

    if (!dateMatch || !timeMatch || (!practiceMatch && !gameMatch)) continue;

    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const date = dateMatch[1];
    const time = timeMatch[1].toUpperCase();
    const type = gameMatch ? "Game" : "Practice";
    const opponent = gameMatch?.[1]?.trim() || "";

    let location = "";
    for (const line of lines) {
      if (
        !line.match(/^(hi families|reminder)/i) &&
        !line.match(
          /(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+[A-Za-z]+\s+\d{1,2}/i,
        ) &&
        !line.match(/practice|game\s+vs|game at|game/i) &&
        !line.match(/arrive|bring|snack duty|uniform/i)
      ) {
        location = line;
        break;
      }
    }

    const notesBits = lines.filter((line) => /arrive|bring|snack duty|uniform/i.test(line));

    const title = type === "Game" ? `Game${opponent ? ` vs ${opponent}` : ""}` : "Practice";
    const notes = notesBits.join(" • ");

    events.push({
      title,
      date,
      time,
      location: location || "TBD",
      opponent: opponent || undefined,
      notes: notes || undefined,
      leaveBy: deriveLeaveBy(time, notes),
      type,
    });
  }

  return events.length
    ? events
    : [
        {
          title: "Practice",
          date: "Thursday April 2",
          time: "5:30 PM",
          location: "Keene Field",
          notes: "Please arrive 15 minutes early • Bring glove, helmet, and water.",
          leaveBy: "4:50 PM",
          type: "Practice",
        },
        {
          title: "Game vs Marshfield",
          date: "Saturday April 4",
          time: "8:10 AM",
          location: "Bog Ice Arena",
          opponent: "Marshfield",
          notes: "Please arrive by 7:30 AM • Snack duty: Emily • Uniforms required.",
          leaveBy: "7:05 AM",
          type: "Game",
        },
      ];
}

const teamPosts: TeamPost[] = [
  {
    team: "Duxbury Dragons AA",
    title: "Saturday Win",
    caption: "Big team effort today. Huge energy, smart defense, and a great finish.",
    date: "Saturday",
  },
  {
    team: "Marshfield Youth Hockey",
    title: "Game Day Reel",
    caption: "Highlights from this morning’s matchup and postgame celebration.",
    date: "Saturday",
  },
  {
    team: "Duxbury Dragons AA",
    title: "Practice Moments",
    caption: "Captains led warmups and the team looked sharp heading into the weekend.",
    date: "Thursday",
  },
];

function AppHeader({ onDemo }: { onDemo: () => void }) {
  return (
    <div className="sticky top-0 z-20 border-b bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-semibold">TeamFlow</div>
            <div className="text-xs text-slate-500">Sports chaos, organized.</div>
          </div>
        </div>
        <div className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
          <span>Weekly Plan</span>
          <span>Reminders</span>
          <span>Team Space</span>
        </div>
        <Button onClick={onDemo} className="rounded-2xl">
          Open Demo
        </Button>
      </div>
    </div>
  );
}

function Hero({ onDemo }: { onDemo: () => void }) {
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-6 py-12 md:grid-cols-2 md:py-20">
      <div className="flex flex-col justify-center">
        <Badge className="mb-4 w-fit rounded-full px-3 py-1">Built for busy sports families</Badge>
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xl text-4xl font-bold leading-tight tracking-tight md:text-6xl"
        >
          Turn sports chaos into a simple game plan for your week.
        </motion.h1>
        <p className="mt-5 max-w-xl text-lg text-slate-600 md:text-xl">
          Paste a team email, schedule update, or coach message. TeamFlow organizes the details,
          tells you where to be, when to leave, and what to remember.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" className="rounded-2xl px-6" onClick={onDemo}>
            Try the Demo <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <Button size="lg" variant="outline" className="rounded-2xl px-6" onClick={onDemo}>
            See Weekly Plan
          </Button>
        </div>
        <div className="mt-8 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
          <FeaturePill icon={CalendarDays} text="Organize schedules" />
          <FeaturePill icon={Bell} text="Smart reminders" />
          <FeaturePill icon={Camera} text="Team memories" />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center"
      >
        <Card className="w-full rounded-[28px] border-0 shadow-2xl shadow-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Sparkles className="h-5 w-5" />
              What families actually need
            </CardTitle>
            <CardDescription>
              Not another league app. A layer that makes required apps usable.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <MiniFeature
              title="Weekly Game Plan"
              description="One clean view for practices, games, locations, and leave-by times."
              icon={CalendarDays}
            />
            <MiniFeature
              title="What do I need to do?"
              description="Snack duty, uniforms, early arrival, and what to bring surfaced automatically."
              icon={CheckCircle2}
            />
            <MiniFeature
              title="Team Space"
              description="Keep photos, reels, highlights, and updates tied to the actual game or event."
              icon={Users}
            />
          </CardContent>
        </Card>
      </motion.div>
    </section>
  );
}

function FeaturePill({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border bg-white px-3 py-3 text-sm shadow-sm">
      <Icon className="h-4 w-4" />
      <span>{text}</span>
    </div>
  );
}

function MiniFeature({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-2xl border bg-slate-50 p-4">
      <div className="mb-2 flex items-center gap-2 font-semibold">
        <Icon className="h-4 w-4" />
        {title}
      </div>
      <div className="text-sm text-slate-600">{description}</div>
    </div>
  );
}

function EventCard({ event }: { event: EventItem }) {
  return (
    <Card className="rounded-3xl border-0 shadow-md shadow-slate-200">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Badge variant={event.type === "Game" ? "default" : "secondary"} className="rounded-full">
                {event.type || "Event"}
              </Badge>
              <span className="text-sm text-slate-500">{event.date}</span>
            </div>
            <h3 className="text-xl font-semibold">{event.title}</h3>
            <div className="mt-3 flex items-center gap-2 text-slate-600">
              <Clock3 className="h-4 w-4" />
              <span>{event.time}</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-slate-600">
              <MapPin className="h-4 w-4" />
              <span>{event.location}</span>
            </div>
            {event.opponent && <div className="mt-2 text-sm text-slate-600">Opponent: {event.opponent}</div>}
            {event.notes && (
              <div className="mt-4 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">{event.notes}</div>
            )}
          </div>
          <div className="min-w-[120px] rounded-2xl bg-slate-900 p-4 text-white shadow-lg">
            <div className="text-xs uppercase tracking-wide text-slate-300">Leave by</div>
            <div className="mt-1 text-2xl font-bold">{event.leaveBy || "TBD"}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DemoApp() {
  const [input, setInput] = useState(sampleInput);
  const [events, setEvents] = useState<EventItem[]>(simpleParse(sampleInput));
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState("plan");

  const groupedEvents = useMemo(() => {
    const grouped: Record<string, EventItem[]> = {};
    events.forEach((event) => {
      if (!grouped[event.date]) grouped[event.date] = [];
      grouped[event.date].push(event);
    });
    return grouped;
  }, [events]);

  const generatePlan = () => {
    const parsed = simpleParse(input);
    setEvents(parsed);
    setSaved(true);
    setActiveTab("plan");
  };

  const addSample = () => {
    setInput(sampleInput);
  };

  return (
    <section className="mx-auto max-w-7xl px-6 pb-20">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">TeamFlow Demo</h2>
          <p className="mt-1 text-slate-600">
            A polished working prototype of the product direction we mapped out.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="rounded-2xl" onClick={addSample}>
            Load Sample Email
          </Button>
          <Button className="rounded-2xl" onClick={generatePlan}>
            Generate Plan
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1.2fr]">
        <Card className="rounded-[28px] border-0 shadow-xl shadow-slate-200">
          <CardHeader>
            <CardTitle>Paste Team Communication</CardTitle>
            <CardDescription>Coach email, team update, copied text, or schedule notes.</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="min-h-[340px] rounded-2xl border-slate-200 text-base"
              placeholder="Paste your sports email here..."
            />
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Smart reminders will be generated from the details below.
              </div>
              {saved && <Badge className="rounded-full">Plan updated</Badge>}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 rounded-2xl">
              <TabsTrigger value="plan" className="rounded-2xl">
                Weekly Plan
              </TabsTrigger>
              <TabsTrigger value="reminders" className="rounded-2xl">
                Reminders
              </TabsTrigger>
              <TabsTrigger value="team" className="rounded-2xl">
                Team Space
              </TabsTrigger>
            </TabsList>

            <TabsContent value="plan" className="mt-6 space-y-4">
              {Object.entries(groupedEvents).map(([day, items]) => (
                <div key={day} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-semibold">{day}</h3>
                    <Separator className="flex-1" />
                  </div>
                  {items.map((event, idx) => (
                    <EventCard key={`${day}-${idx}`} event={event} />
                  ))}
                </div>
              ))}
            </TabsContent>

            <TabsContent value="reminders" className="mt-6">
              <div className="grid gap-4">
                <ReminderCard
                  title="Night Before"
                  body={`Tomorrow: ${events[0]?.title || "Practice"} • ${events[0]?.time || "5:30 PM"} • Leave by ${events[0]?.leaveBy || "4:50 PM"}`}
                />
                <ReminderCard
                  title="Morning Of"
                  body="Uniforms, water, glove, and snack assignment surfaced automatically from team communications."
                />
                <ReminderCard
                  title="Location Safety"
                  body="Future version: if you start driving toward the wrong rink or field, TeamFlow alerts you before it becomes a problem."
                />
              </div>
            </TabsContent>

            <TabsContent value="team" className="mt-6">
              <div className="grid gap-4">
                {teamPosts.map((post, idx) => (
                  <Card key={idx} className="rounded-3xl border-0 shadow-md shadow-slate-200">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm text-slate-500">{post.team}</div>
                          <div className="mt-1 text-xl font-semibold">{post.title}</div>
                          <div className="mt-3 text-slate-600">{post.caption}</div>
                        </div>
                        <Badge variant="secondary" className="rounded-full">
                          {post.date}
                        </Badge>
                      </div>
                      <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                        <Camera className="h-4 w-4" /> Photos, clips, reels, and updates can live in the same
                        team space.
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <StatCard
          title="Organize chaos automatically"
          body="Parents stop digging through emails and apps to find the one detail that matters."
        />
        <StatCard
          title="Know exactly where to be"
          body="Leave-by times and event cards turn information into action."
        />
        <StatCard
          title="Capture the moments too"
          body="Team space adds the social and memory layer without losing utility focus."
        />
      </div>
    </section>
  );
}

function ReminderCard({ title, body }: { title: string; body: string }) {
  return (
    <Card className="rounded-3xl border-0 shadow-md shadow-slate-200">
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-slate-900 p-3 text-white">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <div className="font-semibold">{title}</div>
            <div className="mt-1 text-slate-600">{body}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({ title, body }: { title: string; body: string }) {
  return (
    <Card className="rounded-3xl border-0 shadow-md shadow-slate-200">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <ChevronRight className="h-4 w-4" /> TeamFlow value
        </div>
        <div className="mt-3 text-xl font-semibold">{title}</div>
        <div className="mt-2 text-slate-600">{body}</div>
      </CardContent>
    </Card>
  );
}

export default function TeamFlowPrototype() {
  const [showDemo, setShowDemo] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900">
      <AppHeader onDemo={() => setShowDemo(true)} />
      {!showDemo ? <Hero onDemo={() => setShowDemo(true)} /> : null}
      <DemoApp />
    </div>
  );
}
