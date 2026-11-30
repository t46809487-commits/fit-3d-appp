
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../../firebase";
import type { SocialPost } from "./socialTypes";

const postsCollection = collection(db, "socialPosts");

export async function createSocialPost(content: string) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to create a post.");
  }

  if (!content.trim()) {
    throw new Error("Post cannot be empty.");
  }

  return addDoc(postsCollection, {
    uid: user.uid,
    authorName: user.displayName || "Fitness Member",
    authorPhoto: user.photoURL || "",
    content: content.trim(),
    likes: 0,
    createdAt: serverTimestamp()
  });
}

export async function getSocialPosts(): Promise<SocialPost[]> {
  const postsQuery = query(
    postsCollection,
    orderBy("createdAt", "desc"),
    limit(30)
  );

  const snapshot = await getDocs(postsQuery);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data()
  } as SocialPost));
}
