// Mouse-following glow effect for glass cards
document.querySelectorAll('.glass-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left).toFixed(2);
        const y = (e.clientY - rect.top).toFixed(2);
        
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
    });
});

console.log('Quantum Flux Engine: High-fidelity UI localized.');
