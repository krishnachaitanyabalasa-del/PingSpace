const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_CURRENT_USER = {
  _id: 'demo-user-me',
  name: 'Maya Lin',
  username: 'maya_lin',
  email: 'maya.lin@pingspace.dev',
  bio: 'Product designer crafting calm, high-clarity messaging tools.',
  profilePicture: '',
  isOnline: true,
};

export const DEMO_DIRECTORY_USERS = [
  {
    _id: 'demo-user-1',
    name: 'Liam Carter',
    username: 'liam_c',
    email: 'liam@pingspace.dev',
    bio: 'Frontend architect • Coffee & clean interfaces',
    profilePicture: '',
    isOnline: true,
    lastSeenAt: minsAgo(1),
  },
  {
    _id: 'demo-user-2',
    name: 'Sofia Patel',
    username: 'sofiap',
    email: 'sofia@pingspace.dev',
    bio: 'Building distributed systems & real-time APIs',
    profilePicture: '',
    isOnline: true,
    lastSeenAt: minsAgo(2),
  },
  {
    _id: 'demo-user-3',
    name: 'Noah Bennett',
    username: 'noahb',
    email: 'noah@pingspace.dev',
    bio: 'Design engineer • Typography nerd',
    profilePicture: '',
    isOnline: false,
    lastSeenAt: hoursAgo(2),
  },
  {
    _id: 'demo-user-4',
    name: 'Elena Rostova',
    username: 'elena_r',
    email: 'elena@pingspace.dev',
    bio: 'Mobile UX & accessibility advocate',
    profilePicture: '',
    isOnline: false,
    lastSeenAt: daysAgo(1),
  },
  {
    _id: 'demo-user-5',
    name: 'Marcus Vance',
    username: 'mvance',
    email: 'marcus@pingspace.dev',
    bio: 'Cloud infra & observability',
    profilePicture: '',
    isOnline: true,
    lastSeenAt: minsAgo(3),
  },
  {
    _id: 'demo-user-6',
    name: 'Aria Kim',
    username: 'aria_kim',
    email: 'aria@pingspace.dev',
    bio: 'Motion designer & illustrator',
    profilePicture: '',
    isOnline: false,
    lastSeenAt: hoursAgo(5),
  },
  {
    _id: 'demo-user-7',
    name: 'Devon Brooks',
    username: 'devonb',
    email: 'devon@pingspace.dev',
    bio: 'Full-stack TypeScript & Node.js',
    profilePicture: '',
    isOnline: true,
    lastSeenAt: minsAgo(1),
  },
  {
    _id: 'demo-user-8',
    name: 'Chloe Moreau',
    username: 'chloe_m',
    email: 'chloe@pingspace.dev',
    bio: 'Product researcher based in Montreal',
    profilePicture: '',
    isOnline: false,
    lastSeenAt: hoursAgo(8),
  },
];

const byId = Object.fromEntries(DEMO_DIRECTORY_USERS.map((u) => [u._id, u]));

export const createInitialDemoState = () => {
  const friends = [byId['demo-user-1'], byId['demo-user-2'], byId['demo-user-3'], byId['demo-user-4']];

  const incomingRequests = [
    {
      _id: 'demo-req-in-1',
      sender: byId['demo-user-5'],
      receiver: DEMO_CURRENT_USER,
      status: 'pending',
      createdAt: minsAgo(18),
    },
    {
      _id: 'demo-req-in-2',
      sender: byId['demo-user-6'],
      receiver: DEMO_CURRENT_USER,
      status: 'pending',
      createdAt: hoursAgo(3),
    },
  ];

  const outgoingRequests = [
    {
      _id: 'demo-req-out-1',
      sender: DEMO_CURRENT_USER,
      receiver: byId['demo-user-7'],
      status: 'pending',
      createdAt: hoursAgo(1),
    },
  ];

  const messagesByConversation = {
    'demo-conv-1': [
      {
        _id: 'm1',
        conversation: 'demo-conv-1',
        sender: byId['demo-user-1'],
        content: 'Hey Maya! Just reviewed the new light-blue chat layout.',
        createdAt: daysAgo(1),
        readBy: [{ user: DEMO_CURRENT_USER._id }],
      },
      {
        _id: 'm2',
        conversation: 'demo-conv-1',
        sender: DEMO_CURRENT_USER,
        content: 'Awesome! How do the incoming and outgoing bubble contrasts feel?',
        createdAt: daysAgo(1),
        readBy: [{ user: byId['demo-user-1']._id }],
      },
      {
        _id: 'm3',
        conversation: 'demo-conv-1',
        sender: byId['demo-user-1'],
        content: 'Super crisp! The sky backdrop makes long threads effortless to scan.',
        createdAt: minsAgo(14),
        readBy: [{ user: DEMO_CURRENT_USER._id }],
      },
      {
        _id: 'm4',
        conversation: 'demo-conv-1',
        sender: byId['demo-user-1'],
        content: 'Also added the emoji picker integration right next to the composer 🚀',
        createdAt: minsAgo(13),
        readBy: [{ user: DEMO_CURRENT_USER._id }],
      },
      {
        _id: 'm5',
        conversation: 'demo-conv-1',
        sender: DEMO_CURRENT_USER,
        content: 'Love it! Let us ship the responsive mobile drawer polish next 🩵',
        createdAt: minsAgo(9),
        readBy: [{ user: byId['demo-user-1']._id }],
      },
    ],
    'demo-conv-2': [
      {
        _id: 'm21',
        conversation: 'demo-conv-2',
        sender: byId['demo-user-2'],
        content: 'Morning! Are we syncing on the conversation API endpoints at 3 PM?',
        createdAt: hoursAgo(2),
        readBy: [],
      },
      {
        _id: 'm22',
        conversation: 'demo-conv-2',
        sender: byId['demo-user-2'],
        content: 'I already wired up unread counts and direct message keys ✨',
        createdAt: minsAgo(25),
        readBy: [],
      },
    ],
    'demo-conv-3': [
      {
        _id: 'm31',
        conversation: 'demo-conv-3',
        sender: DEMO_CURRENT_USER,
        content: 'Noah, can you share the Plus Jakarta Sans scale tokens?',
        createdAt: hoursAgo(6),
        readBy: [{ user: byId['demo-user-3']._id }],
      },
      {
        _id: 'm32',
        conversation: 'demo-conv-3',
        sender: byId['demo-user-3'],
        content: 'Sent them over! Tabular numerals on timestamps look super clean now.',
        createdAt: hoursAgo(5),
        readBy: [{ user: DEMO_CURRENT_USER._id }],
      },
    ],
  };

  const conversations = [
    {
      _id: 'demo-conv-1',
      type: 'direct',
      participants: [DEMO_CURRENT_USER, byId['demo-user-1']],
      otherParticipant: byId['demo-user-1'],
      lastMessage: messagesByConversation['demo-conv-1'][4],
      lastMessageAt: minsAgo(9),
      unreadCount: 0,
    },
    {
      _id: 'demo-conv-2',
      type: 'direct',
      participants: [DEMO_CURRENT_USER, byId['demo-user-2']],
      otherParticipant: byId['demo-user-2'],
      lastMessage: messagesByConversation['demo-conv-2'][1],
      lastMessageAt: minsAgo(25),
      unreadCount: 2,
    },
    {
      _id: 'demo-conv-3',
      type: 'direct',
      participants: [DEMO_CURRENT_USER, byId['demo-user-3']],
      otherParticipant: byId['demo-user-3'],
      lastMessage: messagesByConversation['demo-conv-3'][1],
      lastMessageAt: hoursAgo(5),
      unreadCount: 0,
    },
  ];

  return {
    user: DEMO_CURRENT_USER,
    friends,
    incomingRequests,
    outgoingRequests,
    conversations,
    messagesByConversation,
  };
};
