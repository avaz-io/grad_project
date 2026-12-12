import styles from "./HeroVisual.module.css";

// Looks for src/assets/hero.png at build time. import.meta.glob returns an
// empty object when the file does not exist, so the build never breaks:
// drop the image into src/assets/ and it appears here automatically.
const heroImages = import.meta.glob<string>("../../assets/hero.png", {
  eager: true,
  import: "default",
});
const heroImage = Object.values(heroImages)[0];

// The centre of the hero: the 3D image with a warm glow behind it and a
// soft shadow on the "floor" under it. Purely decorative (aria-hidden).
export default function HeroVisual() {
  return (
    <div className={styles.stage} aria-hidden="true">
      <div className={styles.glow} />
      {heroImage ? (
        <img className={styles.image} src={heroImage} alt="" />
      ) : (
        // Placeholder until hero.png exists: a glowing ember orb with a ring.
        <div className={styles.orbWrap}>
          <div className={`${styles.ring} ${styles.ringBack}`} />
          <div className={styles.orb} />
          <div className={`${styles.ring} ${styles.ringFront}`} />
        </div>
      )}
      <div className={styles.floor} />
    </div>
  );
}
