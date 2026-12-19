import SearchBox from "./SearchBox";

function Hero() {
  return (
    <section className="relative flex flex-col items-center justify-center min-h-[85vh] text-center px-6">

      <h1 className="text-6xl font-extrabold leading-tight">

        One Prompt.

        <span className="text-cyan-400">
          Better Answers.
        </span>

      </h1>

      <p className="mt-5 text-zinc-400 text-xl">

        AI Prompt Enhancer + Smart AI Router

      </p>

      <div className="mt-12 w-full">

        <SearchBox />

      </div>

    </section>
  );
}

export default Hero;