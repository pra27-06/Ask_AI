function FeatureCard({icon,title,desc}){

return(

<div className="bg-zinc-900 rounded-3xl p-8 border border-zinc-800 hover:border-cyan-500 duration-300">

<div className="text-5xl">

{icon}

</div>

<h2 className="text-2xl font-bold mt-5">

{title}

</h2>

<p className="mt-4 text-zinc-400">

{desc}

</p>

</div>

);

}

export default FeatureCard;