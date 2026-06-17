export const Avatar = ({ name, size = 'md', active = false }) => {
    const initials = (name || 'GU').substring(0, 2).toUpperCase();
    
    const sizes = {
        sm: 'w-7 h-7 sm:w-8 sm:h-8 text-[10px]',
        md: 'w-10 h-10 md:w-12 md:h-12 text-sm md:text-base'
    };

    const activeSizes = {
        sm: 'w-2 h-2',
        md: 'w-3 h-3 md:w-3.5 md:h-3.5'
    };

    return (
        <div className="relative shrink-0">
            <div className={`${sizes[size]} rounded-full bg-gray-100 flex items-center justify-center text-gray-700 font-bold border border-gray-200 shadow-sm`}>
                {initials}
            </div>
            {active && (
                <div className={`absolute bottom-0 right-0 ${activeSizes[size]} bg-green-500 border-2 border-white rounded-full`}></div>
            )}
        </div>
    );
};