import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/ui'

const UPDATED = 'December 2026'

export function Privacy() {
  const nav = useNavigate()
  return (
    <div className="page legal">
      <PageHeader title="Privacy Policy" sub={`Last updated ${UPDATED}`} back={() => nav(-1)} />
      <div className="card prose">
        <h2>What we collect</h2>
        <ul>
          <li><b>Account:</b> your Google name, email address and profile photo, provided by Google Sign-In (Firebase Authentication).</li>
          <li><b>Training data you enter:</b> goals, experience level, equipment, schedule, optional body measurements (weight, height, age, sex, activity level), workouts, body-weight logs and notes.</li>
          <li><b>On your device:</b> a workout draft, reminder state, your unit preference (kg/lb) and an offline cache, so the app keeps working without a connection.</li>
        </ul>
        <h2>What we do not do</h2>
        <ul>
          <li>We do not sell your data, show ads, or use third-party analytics or advertising trackers.</li>
          <li>We do not share your data with other users. Each account is separated by security rules: only you can read or write your own data.</li>
        </ul>
        <h2>How it is processed</h2>
        <p>Your data is stored in Google Cloud Firestore and authenticated with Firebase Authentication (Google LLC acts as our infrastructure processor). The app is hosted on Vercel. Data is encrypted in transit (HTTPS) and at rest by the providers.</p>
        <h2>Your rights</h2>
        <ul>
          <li><b>Access and portability:</b> Profile → <i>Export all data</i> downloads everything as JSON.</li>
          <li><b>Correction:</b> edit your profile and logs at any time inside the app.</li>
          <li><b>Erasure:</b> Profile → <i>Delete my account</i> permanently removes your data and your sign-in account.</li>
        </ul>
        <p>If you are in the EU/EEA, UK, or another region with data-protection law, you also have the right to object to or restrict processing and to complain to your local authority. Body measurements are optional; you can use the app without them.</p>
        <h2>Retention</h2>
        <p>Your data is kept until you delete it. Deleting your account removes your profile, program, workouts and body-weight logs from Firestore.</p>
        <h2>Children</h2>
        <p>Gofitly is intended for people aged 16 and over. Do not use it if you are younger; ask a parent or qualified coach for guidance instead.</p>
        <h2>Contact</h2>
        <p>Questions or requests about your data: contact the operator of this deployment (the person who gave you the link).</p>
      </div>
      <p className="center mt16"><Link to="/terms">Terms of Use</Link></p>
    </div>
  )
}

export function Terms() {
  const nav = useNavigate()
  return (
    <div className="page legal">
      <PageHeader title="Terms of Use" sub={`Last updated ${UPDATED}`} back={() => nav(-1)} />
      <div className="card prose">
        <h2>Not medical advice</h2>
        <p>Gofitly provides general fitness information and automatically generated training suggestions. It is not medical advice and does not replace a doctor, physiotherapist or qualified coach. Consult a healthcare professional before starting if you have a medical condition, injury, are pregnant, or have not exercised for a long time.</p>
        <h2>Your responsibility</h2>
        <ul>
          <li>Warm up, use sensible loads, and stop immediately if you feel sharp pain, dizziness, chest discomfort or unusual shortness of breath.</li>
          <li>Use a spotter or safety equipment for heavy lifts. Calorie and macro figures are rough estimates.</li>
          <li>You use the app at your own risk. To the extent permitted by law, the operator is not liable for injury or loss arising from its use.</li>
        </ul>
        <h2>Eligibility</h2>
        <p>You must be at least 16 years old to use Gofitly.</p>
        <h2>Your account and data</h2>
        <p>You are responsible for activity on your account. You can export or delete your data at any time from the Profile page. See the <Link to="/privacy">Privacy Policy</Link>.</p>
        <h2>Acceptable use</h2>
        <p>Do not attempt to access other users' data, disrupt the service, or reverse-engineer security controls.</p>
        <h2>Changes</h2>
        <p>The app and these terms may change over time. Continued use means you accept the updated terms.</p>
      </div>
      <p className="center mt16"><Link to="/privacy">Privacy Policy</Link></p>
    </div>
  )
}
