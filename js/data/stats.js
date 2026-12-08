// IPL season leaderboards (CricTracker season stats archives; 2026 adds Wikipedia team-season pages).
// Batting rows: name|matches|runs|strikeRate   Bowling rows: name|matches|wickets|economy|overs  (blank = not published)
const RAW = {
2019: {
bat: `David Warner|12|692|143.87
KL Rahul|14|593|135.39
Quinton de Kock|16|529|132.91
Shikhar Dhawan|16|521|135.68
Andre Russell|14|510|204.82
Chris Gayle|13|490|153.61
Rishabh Pant|16|488|162.67
Virat Kohli|14|464|141.46
Shreyas Iyer|16|463|119.95
Jonny Bairstow|10|445|157.24`,
bowl: `Imran Tahir|17|26|6.7|64.2
Kagiso Rabada|12|25|7.83|47
Deepak Chahar|17|22|7.47|64.3
Shreyas Gopal|14|20|7.23|48
Khaleel Ahmed|9|19|8.24|34.5
Jasprit Bumrah|16|19|6.63|61.4
Mohammed Shami|14|19|8.69|54
Yuzvendra Chahal|14|18|7.82|49.2
Rashid Khan|15|17|6.28|60
Harbhajan Singh|11|16|7.09|44`,
},
2020: {
bat: `KL Rahul|14|670|129.34
Shikhar Dhawan|17|618|144.73
David Warner|16|548|134.64
Shreyas Iyer|17|519|123.28
Ishan Kishan|14|516|145.76
Quinton de Kock|16|503|140.5
Suryakumar Yadav|16|480|145.02
Devdutt Padikkal|15|473|124.8
Virat Kohli|15|466|121.35
AB de Villiers|15|454|158.74`,
bowl: `Kagiso Rabada|17|30|8.35|65.4
Jasprit Bumrah|15|27|6.73|60
Trent Boult|15|25|7.97|57.2
Anrich Nortje|16|22|8.39|61
Yuzvendra Chahal|15|21|7.08|57.1
Rashid Khan|16|20|5.38|64
Jofra Archer|14|20|6.56|55.4
Mohammed Shami|14|20|8.57|53.4
Varun Chakravarthy|13|17|6.85|52
T Natarajan|16|16|8.02|62.5`,
},
2021: {
bat: `Ruturaj Gaikwad|16|635|136.27
Faf du Plessis|16|633|138.21
KL Rahul|13|626|138.8
Shikhar Dhawan|16|587|124.63
Glenn Maxwell|15|513|144.1
Sanju Samson|14|484|136.72
Prithvi Shaw|15|479|159.14
Shubman Gill|17|478|118.91
Mayank Agarwal|12|441|140.45
Rishabh Pant|16|419|128.53`,
bowl: `Harshal Patel|15|32|8.15|56.2
Avesh Khan|16|24|7.38|61
Shardul Thakur|16|21|8.81|59.5
Jasprit Bumrah|14|21|7.45|55
Mohammed Shami|14|19|7.5|52.4
Yuzvendra Chahal|15|18|7.06|53
Varun Chakravarthy|17|18|6.59|68
Arshdeep Singh|12|18|8.27|41.2
Rashid Khan|14|18|6.7|56
Jason Holder|8|16|7.76|31.5`,
},
2022: {
bat: `Jos Buttler|17|863|149.05
KL Rahul|15|616|135.38
Quinton de Kock|15|508|148.97
Hardik Pandya|15|487|131.27
Shubman Gill|16|483|132.33
David Miller|16|481|142.73
Faf du Plessis|16|468|127.52
Shikhar Dhawan|14|460|122.67
Sanju Samson|17|458|146.79
Deepak Hooda|15|451|136.67
Liam Livingstone|14|437|182.08
David Warner|12|432|150.52
Abhishek Sharma|14|426|133.13
Ishan Kishan|14|418|120.11
Rahul Tripathi|14|413|158.24
Shreyas Iyer|14|401|134.56
Tilak Varma|14|397|131.02
Aiden Markram|14|381|139.05
Devdutt Padikkal|17|376|122.88
Ruturaj Gaikwad|14|368|126.46`,
bowl: `Yuzvendra Chahal|17|27||
Wanindu Hasaranga|16|26||
Kagiso Rabada|13|23||
Umran Malik|14|22||
Kuldeep Yadav|14|21||
Josh Hazlewood|12|20||
Mohammed Shami|16|20||
Harshal Patel|15|19||
Rashid Khan|16|19||
Prasidh Krishna|17|19||
T Natarajan|11|18||
Avesh Khan|13|18||
Andre Russell|14|17||
Dwayne Bravo|10|16||
Khaleel Ahmed|10|16||
Umesh Yadav|12|16||
Mukesh Choudhary|13|16||
Trent Boult|16|16||
Jasprit Bumrah|14|15||
Shardul Thakur|14|15||`,
},
2023: {
bat: `Shubman Gill|17|890|157.8
Faf du Plessis|14|730|153.68
Devon Conway|16|672|139.71
Virat Kohli|14|639|139.82
Yashasvi Jaiswal|14|625|163.61
Suryakumar Yadav|16|605|181.14
Ruturaj Gaikwad|16|590|147.5
David Warner|14|516|131.63
Rinku Singh|14|474|149.53
Ishan Kishan|16|454|142.77
Cameron Green|16|452|160.28
Heinrich Klaasen|12|448|177.08
Shivam Dube|16|418|158.33
Nitish Rana|14|413|140.96
Marcus Stoinis|15|408|150
Venkatesh Iyer|14|404|145.85
Glenn Maxwell|14|400|183.49
Jos Buttler|14|392|139.01
Kyle Mayers|13|379|144.11
Shikhar Dhawan|11|373|142.91`,
bowl: `Mohammed Shami|17|28|8.03|65
Mohit Sharma|14|27|8.17|44.1
Rashid Khan|17|27|8.24|67
Piyush Chawla|16|22|8.11|61
Yuzvendra Chahal|14|21|8.18|52.5
Tushar Deshpande|16|21|9.92|56.5
Ravindra Jadeja|16|20|7.56|57
Varun Chakravarthy|14|20|8.15|52.4
Mohammed Siraj|14|19|7.5|50
Matheesha Pathirana|12|19|8.01|46.2
Arshdeep Singh|14|17|9.7|50.5
Ravi Bishnoi|15|16|7.74|50.3
Noor Ahmad|13|16|7.82|47.1
Bhuvneshwar Kumar|14|16|8.33|51
Ravichandran Ashwin|13|14|7.51|49
Akash Madhwal|8|14|8.59|25.3
Jason Behrendorff|12|14|9.21|42
Harshal Patel|14|14|9.66|47
Trent Boult|10|13|8.21|38
Deepak Chahar|10|13|8.74|34`,
},
2024: {
bat: `Virat Kohli|15|741|154.7
Ruturaj Gaikwad|14|583|141.16
Riyan Parag|16|573|149.22
Travis Head|15|567|191.55
Sanju Samson|16|531|153.47
Sai Sudharsan|12|527|141.29
KL Rahul|14|520|136.13
Nicholas Pooran|14|499|178.21
Sunil Narine|15|488|180.74
Abhishek Sharma|16|484|204.22
Heinrich Klaasen|16|479|171.07
Rishabh Pant|13|446|155.4
Faf du Plessis|15|438|161.62
Phil Salt|12|435|182.01
Yashasvi Jaiswal|16|435|155.91
Shubman Gill|12|426|147.4
Rohit Sharma|14|417|150
Tilak Varma|13|416|149.64
Shivam Dube|14|396|162.3
Rajat Patidar|15|395|177.13`,
bowl: `Harshal Patel|14|24|9.73|49
Varun Chakravarthy|15|21|8.04|50
Jasprit Bumrah|13|20|6.48|51.5
T Natarajan|14|19|9.06|51.2
Harshit Rana|13|19|9.08|42.1
Avesh Khan|16|19|9.59|54.5
Arshdeep Singh|14|19|10.03|50.2
Andre Russell|15|19|10.06|29.2
Pat Cummins|16|18|9.28|61
Yuzvendra Chahal|15|18|9.41|58
Sunil Narine|15|17|6.69|55
Tushar Deshpande|13|17|8.83|48
Khaleel Ahmed|14|17|9.58|50
Mukesh Kumar|10|17|10.37|35.3
Mitchell Starc|14|17|10.61|41.5
Trent Boult|16|16|8.31|53.2
Kuldeep Yadav|11|16|8.65|43
Sam Curran|13|16|10.15|41
Yash Dayal|14|15|9.15|50.1
Mohammed Siraj|14|15|9.19|54`,
},
2025: {
bat: `Sai Sudharsan|15|759|156.17
Suryakumar Yadav|16|717|167.92
Virat Kohli|15|657|144.71
Shubman Gill|15|650|155.88
Mitchell Marsh|13|627|163.71
Shreyas Iyer|17|604|175.07
Yashasvi Jaiswal|14|559|159.71
Prabhsimran Singh|17|549|160.53
KL Rahul|13|539|149.72
Jos Buttler|14|538|163.03
Nicholas Pooran|14|524|196.25
Heinrich Klaasen|14|487|172.7
Priyansh Arya|17|475|179.25
Aiden Markram|13|445|148.83
Abhishek Sharma|14|439|193.39
Rohit Sharma|15|418|149.29
Phil Salt|13|403|175.98
Riyan Parag|14|393|166.53
Ajinkya Rahane|13|390|147.73
Ryan Rickelton|14|388|150.97`,
bowl: `Prasidh Krishna|15|25|8.27|59
Noor Ahmad|14|24|8.16|50
Josh Hazlewood|12|22|8.77|44
Trent Boult|16|22|8.97|57.4
Arshdeep Singh|17|21|8.88|58.2
Sai Kishore|15|19|9.25|42.3
Jasprit Bumrah|12|18|6.68|47.2
Varun Chakravarthy|13|17|7.66|50
Krunal Pandya|15|17|8.24|46
Bhuvneshwar Kumar|14|17|9.29|52
Vaibhav Arora|12|17|10.12|42.3
Pat Cummins|14|16|9.06|49.4
Marco Jansen|14|16|9.2|47.1
Mohammed Siraj|15|16|9.25|57
Yuzvendra Chahal|14|16|9.56|45
Harshal Patel|13|16|9.81|43.5
Kuldeep Yadav|14|15|7.08|51
Khaleel Ahmed|14|15|9.58|46.4
Harshit Rana|13|15|10.18|44
Digvesh Rathi|13|14|8.25|52`,
},
};

const ALIAS = { 'R Sai Kishore': 'Sai Kishore', 'Ravisrinivasan Sai Kishore': 'Sai Kishore', 'Digvesh Singh': 'Digvesh Rathi', 'Rasikh Dar': 'Rasikh Salam', 'Mohammad Shami': 'Mohammed Shami', 'Allah Ghazanfar': 'AM Ghazanfar', 'R Ashwin': 'Ravichandran Ashwin' };
export const canon = (n) => ALIAS[n] || n;

// Build {season: {name: [m, runs, sr, wkts, econ, overs]}}
export const STATS = {};
for (const [season, { bat, bowl }] of Object.entries(RAW)) {
  const s = (STATS[season] = {});
  for (const l of bat.split('\n')) { const [n, m, r, sr] = l.split('|'); s[canon(n)] = [+m, +r, +sr, 0, null, 0]; }
  for (const l of bowl.split('\n')) {
    const [n, m, w, e, o] = l.split('|'); const k = canon(n);
    const prev = s[k] || [+m, 0, null, 0, null, 0];
    s[k] = [Math.max(prev[0], +m), prev[1], prev[2], +w, e ? +e : null, o ? +o : 0];
  }
}
