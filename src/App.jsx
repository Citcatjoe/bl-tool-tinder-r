import { useState, useEffect } from 'react'; 
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import EffectTinder from './effect-tinder.esm.js';
import './effect-tinder.scss';
import './App.scss';
// import Titlebar from './components/Titlebar/Titlebar';
// import Calendar from './components/Calendar/Calendar';
import LoadingOverlay from './components/LoadingOverlay/LoadingOverlay';
// import bgImg from '../src/assets/img/bg-xlarge2.png'; // Import de l'image de fond
// import tinderBg from '../src/assets/img/tinderBg.svg'; // Import de l'image de fond
import { fetchWidgetData } from '@rms/services';
import { updateTinderCardVotesTransactional } from '@rms/services';
import { dataLayerPushView, incrementCounterViews } from '@rms/services'; // Import des fonctions analytiques
import { gsap } from 'gsap';
import { getFirestore, doc, runTransaction } from 'firebase/firestore';
 
// Déclaration du composant principal App
function App() {
    // Déclaration des états locaux :
    // - `calendar` : Contient les données du calendrier récupérées depuis Firestore.
    // - `showAll` : Indique si tous les éléments du calendrier doivent être affichés.
    const [docId, setDocId] = useState(null);
    const [tinder, setTinder] = useState(null);
    const [activeCardIndex, setActiveCardIndex] = useState(0);
    const [tinderResults, setTinderResults] = useState(null);
    const [showTinder, setShowTinder] = useState(true);
    const [showResults, setShowResults] = useState(false);
    const [devMode, setDevMode] = useState(false);

    function fetchResults() {
        // Récupère la donnée à jour après les votes
        if (docId) {
            fetchWidgetData(docId).then(data => {
                setTinderResults(data);
                // console.log('Donnée à jour (tinderResults) :', data);
                // console.log('Affichage direct dans fetchResults :', JSON.stringify(data.tinderCards, null, 2));
                
            });
        }
    }

    // useEffect(() => {
    //     if (tinder?.tinderCards) {
    //         console.log('Nombre de tinderCards :', tinder.tinderCards.length);
    //     }
    // }, [tinder]);

    useEffect(() => {
        const cards = tinder?.data?.tinderCards || tinder?.tinderCards;
        if (cards && activeCardIndex === cards.length) {
            fetchResults();
        }
    }, [activeCardIndex, tinder]);

    // useEffect(() => {
    //     console.log('État du suivi (activeCardIndex) :', activeCardIndex);
    // }, [activeCardIndex]);

    // Fonction exécutée lorsque la page est chargée
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const tinderDoc = urlParams.get('tinderDoc'); // Récupère la valeur du paramètre `folderDoc`.

        if (!tinderDoc) {
            console.log('Aucun tinder trouvé.');
            return;
        }

        setDocId(tinderDoc); // Met à jour l'état `docId` avec la valeur de folderDoc

        async function loadTinder() {
            const data = await fetchWidgetData(tinderDoc); // Appel à l'API pour récupérer les données.
            setTinder(data); // Mise à jour de l'état `folder` avec les données récupérées.
            
            // Appeler la fonction dataLayer pour l'impression/affichage
            //dataLayerPushView(tinderDoc, 'TINDER');
            
            // Incrémenter le compteur de vues
            //await incrementViewCounter(tinderDoc);
        }

        loadTinder();
        //console.log('TinderDoc:', tinder);
    }, []); // Le tableau de dépendances vide signifie que cet effet est exécuté une seule fois.

    useEffect(() => {
        if (tinderResults) {
            const swiperEl = document.querySelector('.swiper');
            if (swiperEl) {
                swiperEl.classList.add('fade-out');
                setTimeout(() => {
                    setShowTinder(false);
                    setShowResults(true);
                    const resultsEl = document.querySelector('.results');
                    if (resultsEl) {
                        resultsEl.classList.remove('fade-out');
                    }
                }, 300);
            }
            
            
        }
    }, [tinderResults]);

   
 
    function animateResults() {
        const gaugeFills = document.querySelectorAll('.result-gauge-fill');
        gaugeFills.forEach(fill => {
            const targetWidth = fill.style.width || '100%';
            gsap.fromTo(fill, { width: 0 }, { width: targetWidth, duration: 2, ease: 'power4.out' });
        });

        const percent = document.querySelectorAll('.percent');
        percent.forEach(el => {
            const target = parseInt(el.textContent, 10) || 0;
            gsap.fromTo(el, { innerText: 0 }, {
                innerText: target,
                duration: 2,
                ease: 'power4.out',
                snap: { innerText: 1 },
                onUpdate: function () {
                    el.textContent = `(${Math.round(this.targets()[0].innerText)}%)`;
                }
            });
        });
        
        
    }

    useEffect(() => {
        if (showResults) {
            
            const resultsEl = document.querySelector('.results');
            if (resultsEl) {
                resultsEl.classList.remove('fade-out');
                animateResults();
            }
        }
    }, [showResults]);

    useEffect(() => {
        if (showTinder) {
            // Ajoute la classe 'hint' au premier .card du Swiper rendu
            setTimeout(() => {
                const firstCard = document.querySelector('.swiper .card');
                if (firstCard) {
                    firstCard.classList.add('hint');
                }
            }, 1000); // Exécution juste après le rendu
        }
    }, [showTinder]);

    useEffect(() => {
      if (docId) {
        incrementCounterViews(docId);
        dataLayerPushView(docId, 'TINDER')
      }
    }, [docId]);

    useEffect(() => {
      if (docId && !devMode) {
        // Vérifie si l'utilisateur a déjà voté pour ce document
        const votedKey = `tinder-voted-${docId}`;
        const hasVoted = localStorage.getItem(votedKey) === 'true';
        if (hasVoted) {
          setShowTinder(false);
          setShowResults(true);
          fetchResults();
          setTimeout(() => {
            const resultsEl = document.querySelector('.results');
            if (resultsEl) {
              resultsEl.classList.add('results--hidden');
            }
          }, 10);
          setTimeout(() => {
            const resultsEl = document.querySelector('.results');
            if (resultsEl) {
              resultsEl.classList.remove('fade-out');
              resultsEl.classList.remove('results--hidden');
            }
            animateResults();
          }, 350);
        }
      }
    }, [docId, devMode]);

    return (
        <div>
        <div className="App relative">

            <span className='tinderLabel'>{tinder?.data?.tinderLabel || tinder?.tinderLabel}</span>
            <span className='tinderTitle'>{tinder?.data?.tinderTitle || tinder?.tinderTitle}</span>

            

            {showTinder && (
                <Swiper
                    modules={[Autoplay, Navigation, Pagination, EffectTinder]}
                    effect="tinder"
                    onTinderSwipe={async (s, direction) => {
                        const cards = tinder?.data?.tinderCards || tinder?.tinderCards;
                        if (docId && cards?.length > 0) {
                            try {
                                const currentCardId = cards[activeCardIndex]?.id;
                                await updateTinderCardVotesTransactional(docId, currentCardId, direction);
                                // Marque l'utilisateur comme ayant voté pour ce document (sauf en devMode)
                                if (!devMode) {
                                  localStorage.setItem(`tinder-voted-${docId}`, 'true');
                                }
                            } catch (e) {
                                console.error('Erreur incrémentation Firebase:', e);
                            }
                        }
                        setActiveCardIndex(prev => {
                            const next = prev + 1;
                            //console.log('État du suivi (activeCardIndex) après swipe :', next);
                            return next;
                        });
                    }}
                >
                    {(tinder?.data?.tinderCards || tinder?.tinderCards)?.map((card, idx) => (
                        <SwiperSlide key={idx}>
                            <div className="swiper-tinder-label swiper-tinder-label-yes">Oui!</div>
                            <div className="swiper-tinder-label swiper-tinder-label-no">Non!</div>
                            <div className="card">
                                <div className="cardTxt">
                                    <span className="cardLabel">{card.tinderCardLabel}</span>
                                    <span className="cardTitle">{card.tinderCardTitle}</span>
                            </div>
                        </div>
                    </SwiperSlide>
                    ))}
                    <SwiperSlide className='mandatory'>
                        <div className="card">
                            {/* <div className="cardTxt">
                                <span className="cardTitle">Merci pour<br/>vos avis!</span>
                            </div> */}
                        </div>
                    </SwiperSlide>
                    <button className="swiper-tinder-button swiper-tinder-button-no">
                        <svg id="thumb-down" xmlns="http://www.w3.org/2000/svg" width="30" height="31.67" viewBox="0 0 30 31.67">
                            <g transform="translate(-159 -2639.169)">
                                <path id="Tracé_64" data-name="Tracé 64" d="M166.9,2640.449h-6.795v18.364H166.9l5.288,9.83,7.077-2.867-3.9-6.963h12.313V2652.3l-3.451-11.847H172.192l-5.288,3.481Z" fill="none"/>
                                <path id="Tracé_55" data-name="Tracé 55" d="M20.122,28c.515-.257,1.047-.484,1.554-.756L18.567,20.99H30V11h-.983V7H28.011V3H27V0H13.525a12.483,12.483,0,0,0-1.18.764L9.009,2.79V0H0V20.99H7.454l5.3,10.68,1.35-.663Zm-5.7-25h9.592v3h1.006v4h1.006v4H27v4H13.765L17.7,25.872l-3.556,1.815c-1.777-3.37-3.41-6.815-5.122-10.218L9.008,6.412l.024-.068Zm-8.4,15H3V3H6.014Z" transform="translate(159 2639.169)"/>
                            </g>
                        </svg>
                    </button>
                    <button className="swiper-tinder-button swiper-tinder-button-yes">
                        <svg id="thumb-up" xmlns="http://www.w3.org/2000/svg" width="30" height="31.669" viewBox="0 0 30 31.669">
                            <path id="Tracé_65" data-name="Tracé 65" d="M1.485,12.585V30.306H7.443V25.574l6.618,4.731H24.918l3.856-13.515V11.81H16.355L19.64,5.132,13.166,2.29,7.443,12.585Z" fill="none"/>
                            <path id="Tracé_55" data-name="Tracé 55" d="M20.121,3.672c.515.257,1.047.484,1.554.756L18.567,10.68H30v9.992h-.983v4H28.011v4H27v3H13.525a12.483,12.483,0,0,1-1.18-.764L9.009,28.88v2.79H0V10.68H7.454L12.75,0,14.1.663Zm-5.7,25h9.592v-3h1.006v-4h1.006v-4H27v-4H13.765L17.7,5.8,14.142,3.983C12.365,7.352,10.733,10.8,9.02,14.2L9.008,25.257l.024.068Zm-8.4-15H3v15H6.014Z"/>
                        </svg>
                    </button>
                </Swiper>
            )}

            {showResults && (
                <div className="results fade-out">
                    {(() => {
                        const resCards = tinderResults?.data?.tinderCards || tinderResults?.tinderCards || [];
                        const resVotes = tinderResults?.stats?.tinderVotes || tinderResults?.tinderVotes || {};
                        
                        const allVotesAbove1000 = resCards.every((card, index) => {
                            const cId = card.id || card.uuid;
                            const votes = (cId && resVotes[cId]) ? resVotes[cId] : (resVotes[index] || { yes: 0, no: 0 });
                            const voteCount = (votes.yes || 0) + (votes.no || 0);
                            return voteCount > 1000;
                        });
                        return resCards.map((result, index) => {
                            const cId = result.id;
                            const votes = (cId && resVotes[cId]) ? resVotes[cId] : (resVotes[index] || { yes: 0, no: 0 });
                            const yes = votes.yes || 0;
                            const no = votes.no || 0;
                            const voteCount = yes + no;
                            const votePercentage = voteCount > 0 ? Math.round((yes / voteCount) * 100) : 0;
                            return (
                                <div className="results-card" key={index}>
                                    <span className="result-title">{result.tinderCardTitle}</span>
                                    <div className="result-gauge">
                                        <div className="result-gauge-text">
                                            <span className="result-gauge-text-left">Ça m'intéresse! <span className='percent'>{votePercentage}</span></span>
                                            {allVotesAbove1000 && (
                                                <span className="result-gauge-text-right">{voteCount} votes</span>
                                            )}
                                        </div>
                                        <div className="result-gauge-bg">
                                            <div className="result-gauge-fill" style={{ width: `${votePercentage}%` }}></div>
                                        </div>
                                    </div>
                                </div>
                            );
                        });
                    })()}
                </div>
            )}

            <LoadingOverlay show={tinder === null} />
        </div>
        {(tinder?.data?.tinderLegend || tinder?.tinderLegend)?.display === true && (
          <div className="caption">{(tinder?.data?.tinderLegend || tinder?.tinderLegend)?.txt}</div>
        )}
        </div>
    );
}

export default App;
