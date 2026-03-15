'use client';

export default function MovieCard({ movie, style, handlers, likeOpacity, nopeOpacity }) {
  return (
    <div
      className="relative w-80 rounded-2xl overflow-hidden shadow-2xl select-none touch-none"
      style={style}
      {...handlers}
    >
      {/* Poster */}
      <div className="relative bg-gray-900 aspect-[2/3]">
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            className="w-full h-full object-cover pointer-events-none"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-500 text-6xl">
            🎬
          </div>
        )}

        {/* LIKE overlay */}
        <div
          className="absolute inset-0 flex items-start justify-start p-6 pointer-events-none"
          style={{ opacity: likeOpacity }}
        >
          <span className="border-4 border-green-400 text-green-400 font-black text-3xl px-3 py-1 rounded-lg rotate-[-20deg]">
            LIKE
          </span>
        </div>

        {/* NOPE overlay */}
        <div
          className="absolute inset-0 flex items-start justify-end p-6 pointer-events-none"
          style={{ opacity: nopeOpacity }}
        >
          <span className="border-4 border-red-400 text-red-400 font-black text-3xl px-3 py-1 rounded-lg rotate-[20deg]">
            NOPE
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="bg-gray-800 p-4">
        <h2 className="text-white font-bold text-xl leading-tight">{movie.title}</h2>
        <div className="flex items-center gap-2 mt-1 text-sm text-gray-400">
          <span>{movie.releaseYear}</span>
          <span>·</span>
          <span>⭐ {movie.rating}</span>
          {movie.certification && (
            <>
              <span>·</span>
              <span className="border border-gray-500 text-gray-400 text-xs px-1 rounded">{movie.certification}</span>
            </>
          )}
        </div>
        <p className="text-gray-400 text-sm mt-2 line-clamp-2">{movie.overview}</p>
      </div>
    </div>
  );
}
