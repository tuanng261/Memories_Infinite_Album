fetch('https://search.yahoo.com/search?p=site:open.spotify.com/track+%22See+You+Again%22+%22Tyler,+The+Creator%22')
  .then(r => r.text())
  .then(t => {
    const match = t.match(/open\.spotify\.com\/track\/([a-zA-Z0-9]+)/);
    console.log(match ? match[1] : 'not found');
  });
