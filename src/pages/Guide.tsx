import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui'

function Section({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="card guide-sec" open={open}>
      <summary><h2>{title}</h2></summary>
      <div className="prose">{children}</div>
    </details>
  )
}

export default function Guide() {
  const nav = useNavigate()
  return (
    <div className="page">
      <PageHeader title="User guide" sub="Everything you need to get started" back={() => nav(-1)} />

      <Section title="1. Quick start" open>
        <ol>
          <li><b>Sign in</b> with Google. Every account has its own private data.</li>
          <li><b>Set up your profile</b> (5 short steps): goal, experience level, equipment, how many days per week, and which days. Body measurements are optional.</li>
          <li><b>Tap “Create my program”.</b> Gofitly builds a full weekly plan for you.</li>
          <li><b>Open Home</b> on a training day and tap <i>Start workout</i>. Log your sets, then tap <i>Finish</i>.</li>
        </ol>
        <p>Not sure about your level? Pick the lower one. You can change everything later in Profile.</p>
      </Section>

      <Section title="2. Home">
        <ul>
          <li><b>Today’s card</b> shows your next session. On rest days you can still tap <i>Start early</i>, <i>Free workout</i>, or <i>Choose another session</i>.</li>
          <li><b>This week</b> shows which days you trained and your position in the 4-week cycle (Adapt → Build → Push → Deload).</li>
          <li><b>Stats</b> show your weekly streak, total sessions and volume this week.</li>
          <li><b>Coach tips</b> are suggestions based on your training: stalled lifts, weak muscle groups, missed sessions, when to deload.</li>
          <li><b>Shortcuts</b> jump to body-weight logging, Tools, Progress and the exercise Library.</li>
        </ul>
      </Section>

      <Section title="3. Program and schedule">
        <ul>
          <li>The <b>Schedule</b> tab shows your weekly plan. For each weekday, pick a workout from the drop-down, or choose <i>Rest</i>.</li>
          <li>The <b>Workouts</b> tab lists every session. Tap an exercise to adjust sets and reps or remove it, or use <i>Add exercise</i> to add your own.</li>
          <li><b>Calendar file</b> downloads an .ics file you can add to Google, Apple or Outlook calendar for reliable reminders.</li>
          <li><b>Reminders</b> work while the app or tab is open. For dependable alerts use the calendar export.</li>
          <li>Changing goal, level, equipment, session length or days in Profile rebuilds your program. Your history is kept.</li>
        </ul>
      </Section>

      <Section title="4. Logging a workout">
        <ul>
          <li>Each exercise shows a <b>target</b> (sets × reps), a <b>rest time</b> and a <b>coach suggestion</b> for the weight, based on your last session.</li>
          <li>Enter the weight and reps, then tap the <b>check mark</b> to complete the set. The rest timer starts automatically.</li>
          <li>After a working set you can rate effort with <b>RPE</b> (6–10). RPE 7 means about 3 reps left in the tank; RPE 10 is your absolute limit.</li>
          <li>Tap an exercise name for its picture, steps and tips. Use the swap button to replace it with a similar exercise.</li>
          <li>Tap <i>Warm-up</i> on a main lift after you enter a working weight to add ramp-up sets. Use <i>Add exercise</i> for anything extra.</li>
          <li>Tap a set number to remove that set. A new personal record shows up as <b>New PR!</b></li>
          <li>Your session is saved as a draft automatically. If you close the app by accident, you can continue where you stopped.</li>
          <li>Tap <i>Finish</i> to see a summary and save. <i>Discard this session</i> throws everything away.</li>
        </ul>
      </Section>

      <Section title="5. How the coach works">
        <ul>
          <li><b>Double progression:</b> when you hit the top of the rep range on every set, the coach suggests a heavier weight. If you miss the bottom of the range twice in a row, it suggests a lighter one.</li>
          <li><b>4-week cycle:</b> three progressive weeks, then a lighter <b>Deload</b> week with fewer sets so your body can recover.</li>
          <li><b>Insights</b> flag stalled lifts, fatigue, muscle groups with too little weekly volume, push/pull balance and body-weight trends.</li>
        </ul>
        <p>The coach follows general training principles. It does not replace a qualified trainer or doctor.</p>
      </Section>

      <Section title="6. Progress">
        <ul>
          <li><b>Overview:</b> total sessions, volume, time and PRs, plus sessions per week, volume per week and sets per muscle over the last 7 days.</li>
          <li><b>Strength:</b> pick an exercise to see its estimated 1RM chart, recent sessions and heaviest weight.</li>
          <li><b>Body:</b> log your body weight and see the trend and BMI. Weigh yourself at the same time of day and watch the weekly trend, not daily swings.</li>
          <li><b>History:</b> every past workout. You can delete a session if you logged it by mistake.</li>
        </ul>
      </Section>

      <Section title="7. Library">
        <p>Browse every exercise with a start/end illustration, step-by-step instructions, target muscles and a form tip. Search by name or muscle, filter by muscle group, and switch the equipment filter off to see exercises you cannot do with your current setup.</p>
      </Section>

      <Section title="8. Tools">
        <ul>
          <li><b>1RM:</b> estimates your one-rep max from any weight and reps, with a percentage table.</li>
          <li><b>Plates:</b> tells you which plates to load on each side of the bar.</li>
          <li><b>Warm-up:</b> builds warm-up sets that ramp up to your working weight.</li>
          <li><b>Calories:</b> a Mifflin-St Jeor estimate of daily calories and macros. Treat it as a starting point and adjust after 2–3 weeks.</li>
        </ul>
      </Section>

      <Section title="9. Profile and settings">
        <ul>
          <li><b>Weight unit:</b> switch between kg and lb any time. Your data is stored in kg, so nothing is lost.</li>
          <li><b>Export all data</b> downloads everything as a JSON file.</li>
          <li><b>Delete all my data</b> clears your training data but keeps your sign-in. <b>Delete my account</b> removes both permanently.</li>
          <li>See the <Link to="/privacy">Privacy Policy</Link> and <Link to="/terms">Terms of Use</Link>.</li>
        </ul>
      </Section>

      <Section title="10. Install on your phone or computer">
        <ul>
          <li><b>Android (Chrome):</b> menu ⋮ → <i>Install app</i> or <i>Add to Home screen</i>.</li>
          <li><b>iPhone (Safari):</b> Share button → <i>Add to Home Screen</i>.</li>
          <li><b>Desktop (Chrome/Edge):</b> click the install icon at the right of the address bar.</li>
        </ul>
        <p>Once installed, Gofitly opens like a normal app and works offline at the gym. Your changes sync when you are back online.</p>
      </Section>

      <Section title="11. Safety">
        <ul>
          <li>Warm up for 5–8 minutes before lifting.</li>
          <li>Choose loads that leave 2–3 reps in reserve, especially in the first weeks.</li>
          <li>Stop if you feel sharp pain, dizziness, chest discomfort or unusual shortness of breath.</li>
          <li>Use a spotter or safety pins for heavy squats and presses.</li>
          <li>See a doctor first if you have a medical condition, an injury, or are pregnant.</li>
        </ul>
      </Section>

      <Section title="12. Troubleshooting">
        <ul>
          <li><b>I only see “Try demo mode”:</b> the app is not connected to Firebase. Add the VITE_FIREBASE_* variables in Vercel and redeploy.</li>
          <li><b>Google sign-in fails:</b> add your site’s domain to Firebase → Authentication → Settings → Authorized domains.</li>
          <li><b>Data does not save:</b> check your connection and that the Firestore rules are published.</li>
          <li><b>The app looks outdated:</b> close and reopen it, or reload the page once. Updates install automatically.</li>
        </ul>
      </Section>
    </div>
  )
}
