const LIQUID_COLORS = {
    hot: '#7a3e1d',       
    cold: '#d2384b',     
    alco: '#f07d1a',     
    'non-alco': '#8cc84b', 
};

const pourDuration = drink => {
    const minutes = drink.timeMinutes || 5;            
    return Math.min(0.8 + minutes * 0.12, 2.6);        
};
const fillLevel = drink => Math.min(0.55 + drink.ingredients.length * 0.08, 0.92);

function createGlassMarkup() {
    return `
        <div class="pour" aria-hidden="true">
            <div class="pour__stream"></div>
            <div class="pour__glass">
                <div class="pour__liquid"></div>
                <span class="pour__bubble"></span>
                <span class="pour__bubble"></span>
                <span class="pour__bubble"></span>
            </div>
        </div>
        <button type="button" class="btn-secondary pour__replay">↻ Налити ще раз</button>`;
}

function startPour(container, drink) {
    const pour = container.querySelector('.pour');
    if (!pour) return;

    pour.style.setProperty('--liquid-color', LIQUID_COLORS[drink.type] || LIQUID_COLORS.cold);
    pour.style.setProperty('--fill', fillLevel(drink));
    pour.style.setProperty('--pour-duration', `${pourDuration(drink)}s`);

    pour.classList.remove('is-pouring', 'is-full');
    void pour.offsetWidth;
    pour.classList.add('is-pouring');

    const liquid = pour.querySelector('.pour__liquid');
    liquid.addEventListener('transitionend', () => {
        pour.classList.add('is-full');
        console.log(`Анімація: «${drink.name}» налито (${Math.round(fillLevel(drink) * 100)} %)`);
    }, { once: true });

    container.querySelector('.pour__replay')?.addEventListener('click', () => startPour(container, drink), { once: true });
}