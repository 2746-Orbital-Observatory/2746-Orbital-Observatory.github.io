(() => {
const outcomes = {
 none: 'If a test sensitive enough to detect the registered effect finds none in the holdout data, that counts against the specific effect you predicted. A noisy or short record is inconclusive.',
 shared: 'If the apparent link disappears when you account for a shared driver, that favors the shared-driver explanation. It does not establish a direct effect in either direction.',
 forward: 'If the registered magnetic-to-spin signal holds up on unseen dates and in an independent replication, that supports that prediction. It does not prove the reverse direction or identify the cause by itself.',
 reverse: 'If the registered spin-to-magnetic signal replicates, that supports that direction only. It does not establish that magnetic drift moves the spin axis.',
 both: 'If both registered signals replicate, each improves prediction beyond controls, and a shared driver does not explain them, the two-way hypothesis gains support. It still needs a mechanism and an estimate of the effect.'
};
const picker = document.getElementById('test-outcome');
const readout = document.getElementById('test-readout');
const update = () => { readout.textContent = outcomes[picker.value] || ''; };
picker.addEventListener('change', update);
update();
})();
