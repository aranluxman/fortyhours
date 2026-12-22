import { todayInToronto } from './hours'

/* Demo mode: sample data that lives only in this browser tab.
   Same shape as the real source in activities.jsx, so no page needs to know. */

export const DEMO_USER = { id: 'demo', email: 'demo@example.com', user_metadata: { full_name: 'Jordan Lee' } }

export const DEMO_PROFILE = {
  id: 'demo',
  full_name: 'Jordan Lee',
  school: 'Demo Secondary School',
  student_number: '',
  graduation_year: null,
  guidance_email: null,
  congrats_sent_at: null,
}

function daysAgo(n) {
  const [y, m, d] = todayInToronto().split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10)
}

function seed() {
  const sam = { supervisor_name: 'Sam Patel', supervisor_email: 'sam.patel@example.com' }
  const rows = [
    { organization: 'Markham Food Bank', hours: 5, ago: 2, description: 'Sorted donations and packed hampers for families.', ...sam },
    { organization: 'Markham Public Library', hours: 4.5, ago: 9, description: 'Helped run the kids’ reading club and reshelved books.', supervisor_name: 'Maya Chen', supervisor_email: 'maya.chen@example.com' },
    { organization: 'City of Markham Recreation', hours: 6, ago: 16, description: 'Set up and coached drills at a youth basketball day.' },
    { organization: 'Markham Food Bank', hours: 3, ago: 34, description: 'Checked expiry dates and stocked shelves.', ...sam },
    { organization: 'Markham Public Library', hours: 4, ago: 55, description: 'Taught seniors how to use video calls.', supervisor_name: 'Maya Chen', supervisor_email: 'maya.chen@example.com' },
    { organization: 'Markham Food Bank', hours: 5, ago: 76, description: 'Weekend food drive at the front doors.', ...sam },
  ]
  return rows.map(({ ago, ...r }, i) => ({
    id: `demo-${i + 1}`, supervisor_name: '', supervisor_email: '', ...r,
    activity_date: daysAgo(ago), created_at: `${daysAgo(ago)}T20:00:00Z`,
  }))
}

/** A fresh in-memory copy of the sample activities. */
export function createDemoSource() {
  const rows = seed()
  return {
    list: async () => rows,
    save: async (values, id) => {
      const old = rows.find((r) => r.id === id)
      return { id: id ?? crypto.randomUUID(), created_at: old?.created_at ?? new Date().toISOString(), ...values }
    },
    remove: async () => {},
    milestone: async () => null, // no emails in the demo
  }
}

const DISCLAIMER = 'AI suggestions, not real listings. Always confirm a placement with your guidance office before you start.'

/** Five fixed samples. No AI call. */
export async function demoSuggestions(city) {
  await new Promise((r) => setTimeout(r, 500)) // long enough to see the loading state
  return {
    disclaimer: DISCLAIMER,
    suggestions: [
      { title: 'Youth basketball helper', why: 'You like sports, and younger kids need patient helpers at practices and tournaments.', where_to_look: [`City of ${city} recreation centres`, 'Your own school’s athletics office'], first_step: 'Ask the front desk at a recreation centre how teens can help with youth sports.', good_for: 'Ages 14+ · Weekends' },
      { title: 'Library reading buddy', why: 'Read with younger students and help them feel good about books.', where_to_look: [`${city} Public Library branches`, 'Elementary schools near you'], first_step: 'Ask a librarian if they take teen volunteers, and when the next intake is.', good_for: 'Ages 14+ · After school' },
      { title: 'Food bank sorter', why: 'Quick, hands-on work where you see the results the same day.', where_to_look: [`Community food banks in ${city}`, 'Places of worship that run food drives'], first_step: 'Call a food bank near you and ask about their minimum age for sorting shifts.', good_for: 'Groups · Saturdays' },
      { title: 'Tech coach for seniors', why: 'If you can set up a phone, you can teach someone to video call their family.', where_to_look: [`Seniors’ centres in ${city}`, 'Retirement residences near you'], first_step: 'Write a three-line note about what you can teach, then bring it to a seniors’ centre.', good_for: 'Patient teachers' },
      { title: 'Park clean-up crew', why: 'Get outside, move around and leave a place better than you found it.', where_to_look: [`City of ${city} parks events`, 'Your school’s eco club'], first_step: 'Ask your eco club teacher when the next clean-up day is.', good_for: 'Outdoors · Any season' },
    ],
  }
}
