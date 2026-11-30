
import CommunityFeed from "./CommunityFeed";
import "./social.css";

export default function SocialScreen() {
  return (
    <main className="social-screen">
      <header className="social-header">
        <div>
          <span className="social-label">FIT3D COMMUNITY</span>
          <h1>Social Hub</h1>
          <p>Connect. Train. Grow together.</p>
        </div>
      </header>

      <nav className="social-navigation">
        <button>Feed</button>
        <button>Friends</button>
        <button>Challenges</button>
        <button>Rewards</button>
        <button>Groups</button>
        <button>Explore</button>
      </nav>

      <CommunityFeed />
    </main>
  );
}
