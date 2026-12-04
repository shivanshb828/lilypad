/**
 * Sample message threads for demo mode. Each thread is between the signed-in
 * demo tenant ("you") and a host, about one listing. The store appends the
 * user's own replies.
 */
export type DemoConversation = {
  id: string;
  listingSlug: string;
  hostUsername: string;
  subject: string;
  messages: { id: string; from: "you" | "host" | "system"; body: string; at: string }[];
};

export const DEMO_CONVERSATIONS: DemoConversation[] = [
  {
    id: "conv_1",
    listingSlug: "sunny-3-bed-kelton-ave-westwood",
    hostUsername: "abigail_hsu",
    subject: "Sunny 3-bed on Kelton Ave",
    messages: [
      {
        id: "m1",
        from: "you",
        body: "Hi Abigail. Three of us are interning at Tidewater on Wilshire from June 6 to August 29. Is the whole unit still open for those dates?",
        at: "2026-11-18T17:02:00Z",
      },
      {
        id: "m2",
        from: "host",
        body: "Yes, still open. The dates work; my lease runs through September so there is some slack on the end. Each bedroom has a queen and a desk. Parking is two tandem spots in the garage.",
        at: "2026-11-18T18:40:00Z",
      },
      {
        id: "m3",
        from: "you",
        body: "Great. Does the building allow a sublet of the whole place, and is the deposit the full $3,300 up front?",
        at: "2026-11-18T19:05:00Z",
      },
      {
        id: "m4",
        from: "host",
        body: "My lease allows subletting with written notice, which I have already given. Deposit is collected by Lilypad with the first month and released to me after you confirm move-in.",
        at: "2026-11-19T02:12:00Z",
      },
    ],
  },
  {
    id: "conv_2",
    listingSlug: "private-room-gayley-ave-westwood",
    hostUsername: "diego_ramirez",
    subject: "Private room on Gayley Ave",
    messages: [
      {
        id: "m5",
        from: "you",
        body: "Is the room still available from mid-June? I would be the only person in the apartment most days since my roommate would be your roommate who is staying?",
        at: "2026-11-22T20:15:00Z",
      },
      {
        id: "m6",
        from: "host",
        body: "Available from June 10. My roommate Hana is staying for the summer; she is a grad student and is usually at the lab until 7. The room has a lock and its own closet.",
        at: "2026-11-22T22:48:00Z",
      },
      {
        id: "m7",
        from: "system",
        body: "Diego's street address will be shown once she accepts a booking request.",
        at: "2026-11-22T22:48:01Z",
      },
    ],
  },
];
