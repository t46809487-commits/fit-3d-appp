
export interface SocialPost {
  id: string;
  uid: string;
  authorName: string;
  authorPhoto: string;
  content: string;
  workoutName?: string;
  likes: number;
  createdAt?: unknown;
}

export interface FitnessProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  bio: string;
  xp: number;
  level: number;
  followers: number;
  following: number;
}

export interface FitnessChallenge {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  participants: number;
}
