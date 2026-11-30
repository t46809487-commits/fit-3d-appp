
import { useEffect, useState } from "react";
import { createSocialPost, getSocialPosts } from "./socialService";
import type { SocialPost } from "./socialTypes";

export default function CommunityFeed() {
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPosts() {
    try {
      setLoading(true);
      setPosts(await getSocialPosts());
      setError("");
    } catch {
      setError("Could not load community posts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPosts();
  }, []);

  async function handlePost() {
    try {
      await createSocialPost(content);
      setContent("");
      await loadPosts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to publish post."
      );
    }
  }

  return (
    <section className="community-feed">
      <div className="social-create">
        <h2>Share your fitness journey</h2>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What did you achieve today?"
          maxLength={1000}
        />

        <button
          onClick={handlePost}
          disabled={!content.trim()}
        >
          Publish Post
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {loading ? (
        <p>Loading community...</p>
      ) : (
        posts.map((post) => (
          <article className="social-post" key={post.id}>
            <div className="post-author">
              {post.authorPhoto && (
                <img src={post.authorPhoto} alt="" />
              )}
              <strong>{post.authorName}</strong>
            </div>

            <p>{post.content}</p>

            {post.workoutName && (
              <p>Workout: {post.workoutName}</p>
            )}

            <span>♥ {post.likes}</span>
          </article>
        ))
      )}
    </section>
  );
}
