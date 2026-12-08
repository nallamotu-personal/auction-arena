// IPL 2026 mini auction (Abu Dhabi, 16 Dec 2025) — real data.
// Sources: IPL/BCCI auction list (via InsideSport), retained squads & salaries (Wikipedia/ESPNcricinfo),
// sold results (Wikipedia auction table), IPL 2026 season leaderboards (CricTracker, Wikipedia team season pages).
// All money values are in INR lakh (100 lakh = 1 crore).

export const AUCTION = {
  id: '2026-mini',
  title: 'IPL 2026 Mini Auction',
  venue: 'Etihad Arena, Abu Dhabi',
  date: '16 December 2025',
  type: 'mini',
  season: 2026,
  squadMax: 25,
  squadMin: 18,
  overseasMax: 8,
  realTotalSpent: 21545,
  realPlayersSold: 77,
};

// Real 2026 league finish, for the "what really happened" comparison.
export const TEAMS = [
  { id: 'CSK', name: 'Chennai Super Kings', city: 'Chennai', c1: '#F9CD05', c2: '#0A4DA2', ink: '#1a1400', purse: 4340, slots: 9, os: 4, real: '8th in league', persona: { star: 0.9, youth: 1.25, aggression: 1.1, spin: 1.15, pace: 1.0 } },
  { id: 'DC', name: 'Delhi Capitals', city: 'Delhi', c1: '#2561C8', c2: '#EF1B23', ink: '#fff', purse: 2180, slots: 8, os: 5, real: '6th in league', persona: { star: 1.0, youth: 1.1, aggression: 1.0, spin: 0.95, pace: 1.05 } },
  { id: 'GT', name: 'Gujarat Titans', city: 'Ahmedabad', c1: '#1C2C5B', c2: '#C8A951', ink: '#fff', purse: 1290, slots: 5, os: 4, real: 'Runners-up', persona: { star: 1.0, youth: 0.95, aggression: 0.95, spin: 1.0, pace: 1.1 } },
  { id: 'KKR', name: 'Kolkata Knight Riders', city: 'Kolkata', c1: '#5B2D8E', c2: '#E8B13A', ink: '#fff', purse: 6430, slots: 13, os: 6, real: '7th in league', persona: { star: 1.3, youth: 0.95, aggression: 1.2, spin: 1.0, pace: 1.1 } },
  { id: 'LSG', name: 'Lucknow Super Giants', city: 'Lucknow', c1: '#1F5FD1', c2: '#F28B00', ink: '#fff', purse: 2295, slots: 6, os: 4, real: '10th in league', persona: { star: 1.15, youth: 1.05, aggression: 1.15, spin: 1.0, pace: 1.0 } },
  { id: 'MI', name: 'Mumbai Indians', city: 'Mumbai', c1: '#0B5BB5', c2: '#D1AB3E', ink: '#fff', purse: 275, slots: 5, os: 1, real: '9th in league', persona: { star: 1.0, youth: 1.2, aggression: 0.9, spin: 1.0, pace: 1.0 } },
  { id: 'PBKS', name: 'Punjab Kings', city: 'Mullanpur', c1: '#D71920', c2: '#C0C4C8', ink: '#fff', purse: 1150, slots: 4, os: 2, real: '5th in league', persona: { star: 0.95, youth: 1.0, aggression: 1.0, spin: 0.95, pace: 1.05 } },
  { id: 'RR', name: 'Rajasthan Royals', city: 'Jaipur', c1: '#E4247C', c2: '#254AA5', ink: '#fff', purse: 1605, slots: 9, os: 1, real: 'Lost Qualifier 2 (4th in league)', persona: { star: 0.95, youth: 1.2, aggression: 1.0, spin: 1.15, pace: 1.0 } },
  { id: 'RCB', name: 'Royal Challengers Bengaluru', city: 'Bengaluru', c1: '#D81E2A', c2: '#1A1A1A', ink: '#fff', purse: 1640, slots: 8, os: 2, real: 'Champions', persona: { star: 1.0, youth: 1.1, aggression: 1.0, spin: 1.0, pace: 1.1 } },
  { id: 'SRH', name: 'Sunrisers Hyderabad', city: 'Hyderabad', c1: '#F26522', c2: '#1A1A1A', ink: '#1a0a00', purse: 2550, slots: 10, os: 2, real: 'Lost Eliminator (3rd in league)', persona: { star: 1.05, youth: 1.05, aggression: 1.1, spin: 1.1, pace: 1.0 } },
];

// Retained squads: [name, country, role, salary(lakh)]. Roles: BAT, WK, AR, PACE, SPIN
export const RETAINED = {
  CSK: [['Ruturaj Gaikwad','India','BAT',1800],['Sanju Samson','India','WK',1800],['Shivam Dube','India','AR',1200],['Noor Ahmad','Afghanistan','SPIN',1000],['Khaleel Ahmed','India','PACE',480],['MS Dhoni','India','WK',400],['Anshul Kamboj','India','PACE',340],['Dewald Brevis','South Africa','BAT',220],['Gurjapneet Singh','India','PACE',220],['Nathan Ellis','Australia','PACE',200],['Jamie Overton','England','AR',150],['Mukesh Choudhary','India','PACE',30],['Ramakrishna Ghosh','India','AR',30],['Shreyas Gopal','India','SPIN',30],['Ayush Mhatre','India','BAT',30],['Urvil Patel','India','WK',30]],
  DC: [['Axar Patel','India','AR',1650],['KL Rahul','India','WK',1400],['Kuldeep Yadav','India','SPIN',1325],['Mitchell Starc','Australia','PACE',1175],['T Natarajan','India','PACE',1075],['Tristan Stubbs','South Africa','BAT',1000],['Mukesh Kumar','India','PACE',800],['Nitish Rana','India','BAT',420],['Abishek Porel','India','WK',400],['Ashutosh Sharma','India','BAT',380],['Sameer Rizvi','India','BAT',95],['Dushmantha Chameera','Sri Lanka','PACE',75],['Karun Nair','India','BAT',50],['Madhav Tiwari','India','AR',40],['Ajay Mandal','India','AR',30],['Tripurana Vijay','India','SPIN',30],['Vipraj Nigam','India','SPIN',30]],
  GT: [['Rashid Khan','Afghanistan','SPIN',1800],['Shubman Gill','India','BAT',1650],['Jos Buttler','England','WK',1575],['Mohammed Siraj','India','PACE',1225],['Kagiso Rabada','South Africa','PACE',1075],['Prasidh Krishna','India','PACE',950],['Sai Sudharsan','India','BAT',850],['Rahul Tewatia','India','AR',400],['Shahrukh Khan','India','BAT',400],['Washington Sundar','India','AR',320],['Sai Kishore','India','SPIN',200],['Glenn Phillips','New Zealand','BAT',200],['Arshad Khan','India','PACE',130],['Gurnoor Brar','India','PACE',130],['Ishant Sharma','India','PACE',75],['Jayant Yadav','India','SPIN',75],['Kumar Kushagra','India','WK',65],['Anuj Rawat','India','WK',30],['Manav Suthar','India','SPIN',30],['Nishant Sindhu','India','AR',30]],
  KKR: [['Rinku Singh','India','BAT',1300],['Sunil Narine','West Indies','AR',1200],['Varun Chakravarthy','India','SPIN',1200],['Harshit Rana','India','PACE',400],['Ramandeep Singh','India','AR',400],['Angkrish Raghuvanshi','India','BAT',300],['Vaibhav Arora','India','PACE',180],['Ajinkya Rahane','India','BAT',150],['Rovman Powell','West Indies','BAT',150],['Manish Pandey','India','BAT',75],['Umran Malik','India','PACE',75],['Anukul Roy','India','AR',40]],
  LSG: [['Rishabh Pant','India','WK',2700],['Nicholas Pooran','West Indies','WK',2100],['Mayank Yadav','India','PACE',1100],['Mohammed Shami','India','PACE',1000],['Avesh Khan','India','PACE',975],['Abdul Samad','India','BAT',420],['Ayush Badoni','India','BAT',400],['Mohsin Khan','India','PACE',400],['Mitchell Marsh','Australia','AR',340],['Shahbaz Ahmed','India','AR',240],['Aiden Markram','South Africa','BAT',200],['Manimaran Siddharth','India','SPIN',75],['Matthew Breetzke','South Africa','BAT',75],['Akash Singh','India','PACE',30],['Arjun Tendulkar','India','AR',30],['Arshin Kulkarni','India','AR',30],['Himmat Singh','India','BAT',30],['Digvesh Rathi','India','SPIN',30],['Prince Yadav','India','PACE',30]],
  MI: [['Jasprit Bumrah','India','PACE',1800],['Hardik Pandya','India','AR',1635],['Suryakumar Yadav','India','BAT',1635],['Rohit Sharma','India','BAT',1630],['Trent Boult','New Zealand','PACE',1250],['Deepak Chahar','India','PACE',925],['Tilak Varma','India','BAT',800],['Will Jacks','England','AR',525],['Naman Dhir','India','AR',525],['Allah Ghazanfar','Afghanistan','SPIN',480],['Sherfane Rutherford','West Indies','BAT',260],['Shardul Thakur','India','AR',200],['Mitchell Santner','New Zealand','SPIN',200],['Ryan Rickelton','South Africa','WK',100],['Corbin Bosch','South Africa','AR',75],['Robin Minz','India','WK',65],['Raj Angad Bawa','India','AR',30],['Ashwani Kumar','India','PACE',30],['Raghu Sharma','India','SPIN',30],['Mayank Markande','India','SPIN',30]],
  PBKS: [['Shreyas Iyer','India','BAT',2675],['Arshdeep Singh','India','PACE',1800],['Yuzvendra Chahal','India','SPIN',1800],['Marcus Stoinis','Australia','AR',1100],['Marco Jansen','South Africa','AR',700],['Shashank Singh','India','BAT',550],['Nehal Wadhera','India','BAT',420],['Prabhsimran Singh','India','WK',400],['Priyansh Arya','India','BAT',380],['Mitchell Owen','Australia','AR',300],['Azmatullah Omarzai','Afghanistan','AR',240],['Lockie Ferguson','New Zealand','PACE',200],['Vijaykumar Vyshak','India','PACE',180],['Yash Thakur','India','PACE',160],['Harpreet Brar','India','SPIN',150],['Vishnu Vinod','India','WK',95],['Xavier Bartlett','Australia','PACE',80],['Pyla Avinash','India','BAT',30],['Harnoor Pannu','India','BAT',30],['Musheer Khan','India','AR',30],['Suryansh Shedge','India','AR',30]],
  RR: [['Yashasvi Jaiswal','India','BAT',1800],['Riyan Parag','India','AR',1400],['Ravindra Jadeja','India','AR',1400],['Dhruv Jurel','India','WK',1400],['Jofra Archer','England','PACE',1250],['Shimron Hetmyer','West Indies','BAT',1100],['Tushar Deshpande','India','PACE',650],['Sandeep Sharma','India','PACE',400],['Nandre Burger','South Africa','PACE',350],['Sam Curran','England','AR',240],['Kwena Maphaka','South Africa','PACE',150],['Vaibhav Sooryavanshi','India','BAT',110],['Donovan Ferreira','South Africa','WK',100],['Shubham Dubey','India','BAT',80],['Yudhvir Singh','India','PACE',35],['Lhuan-dre Pretorius','South Africa','WK',30]],
  RCB: [['Virat Kohli','India','BAT',2100],['Josh Hazlewood','Australia','PACE',1250],['Phil Salt','England','WK',1150],['Rajat Patidar','India','BAT',1100],['Jitesh Sharma','India','WK',1100],['Bhuvneshwar Kumar','India','PACE',1075],['Rasikh Salam','India','PACE',600],['Krunal Pandya','India','AR',575],['Yash Dayal','India','PACE',500],['Tim David','Australia','BAT',300],['Suyash Sharma','India','SPIN',260],['Jacob Bethell','England','AR',260],['Devdutt Padikkal','India','BAT',200],['Nuwan Thushara','Sri Lanka','PACE',160],['Romario Shepherd','West Indies','AR',150],['Swapnil Singh','India','SPIN',50],['Abhinandan Singh','India','PACE',30]],
  SRH: [['Heinrich Klaasen','South Africa','WK',2300],['Pat Cummins','Australia','PACE',1800],['Travis Head','Australia','BAT',1400],['Abhishek Sharma','India','AR',1400],['Ishan Kishan','India','WK',1125],['Harshal Patel','India','PACE',800],['Nitish Kumar Reddy','India','AR',600],['Eshan Malinga','Sri Lanka','PACE',120],['Brydon Carse','England','PACE',100],['Jaydev Unadkat','India','PACE',100],['Kamindu Mendis','Sri Lanka','AR',75],['Zeeshan Ansari','India','SPIN',40],['Smaran Ravichandran','India','BAT',30],['Aniket Verma','India','BAT',30],['Harsh Dubey','India','SPIN',30]],
};

// Official auction list (359 players): srNo|set|setCode|name|country|age|base(lakh)
const POOL_RAW = `1|1|BA1|Devon Conway|New Zealand|34|200
2|1|BA1|Jake Fraser-McGurk|Australia|23|200
3|1|BA1|Cameron Green|Australia|26|200
4|1|BA1|Sarfaraz Khan|India|28|75
5|1|BA1|David Miller|South Africa|36|200
6|1|BA1|Prithvi Shaw|India|26|75
7|2|AL1|Gus Atkinson|England|28|200
8|2|AL1|Wanindu Hasaranga|Sri Lanka|28|200
9|2|AL1|Deepak Hooda|India|30|75
10|2|AL1|Venkatesh Iyer|India|31|200
11|2|AL1|Liam Livingstone|England|32|200
12|2|AL1|Wiaan Mulder|South Africa|28|100
13|2|AL1|Rachin Ravindra|New Zealand|26|200
14|3|WK1|Finn Allen|New Zealand|26|200
15|3|WK1|Jonny Bairstow|England|36|100
16|3|WK1|KS Bharat|India|32|75
17|3|WK1|Quinton de Kock|South Africa|33|100
18|3|WK1|Ben Duckett|England|31|200
19|3|WK1|Rahmanullah Gurbaz|Afghanistan|24|150
20|3|WK1|Jamie Smith|England|25|200
21|4|FA1|Gerald Coetzee|South Africa|25|200
22|4|FA1|Akash Deep|India|29|100
23|4|FA1|Jacob Duffy|New Zealand|31|200
24|4|FA1|Fazalhaq Farooqi|Afghanistan|25|100
25|4|FA1|Matt Henry|New Zealand|34|200
26|4|FA1|Spencer Johnson|Australia|30|150
27|4|FA1|Shivam Mavi|India|27|75
28|4|FA1|Anrich Nortje|South Africa|32|200
29|4|FA1|Matheesha Pathirana|Sri Lanka|23|200
30|5|SP1|Ravi Bishnoi|India|25|200
31|5|SP1|Rahul Chahar|India|26|100
32|5|SP1|Akeal Hosein|West Indies|32|200
33|5|SP1|Mujeeb Ur Rahman|Afghanistan|25|200
34|5|SP1|Maheesh Theekshana|Sri Lanka|25|200
35|6|UBA1|Aarya Desai|India|23|30
36|6|UBA1|Yash Dhull|India|23|30
37|6|UBA1|Abhinav Manohar|India|31|30
38|6|UBA1|Anmolpreet Singh|India|28|30
39|6|UBA1|Atharva Taide|India|25|30
40|6|UBA1|Abhinav Tejrana|India|25|30
41|7|UAL1|Auqib Nabi|India|29|30
42|7|UAL1|Rajvardhan Hangargekar|India|23|40
43|7|UAL1|Tanush Kotian|India|27|30
44|7|UAL1|Shivang Kumar|India|23|30
45|7|UAL1|Mahipal Lomror|India|26|50
46|7|UAL1|Kamlesh Nagarkoti|India|26|30
47|7|UAL1|Vijay Shankar|India|35|30
48|7|UAL1|Sanvir Singh|India|29|30
49|7|UAL1|Eden Tom Apple|India|20|30
50|7|UAL1|Prashant Veer|India|20|30
51|8|UWK1|Ruchit Ahir|India|25|30
52|8|UWK1|Vansh Bedi|India|23|30
53|8|UWK1|Mukul Choudhary|India|21|30
54|8|UWK1|Tushar Raheja|India|25|30
55|8|UWK1|Kartik Sharma|India|19|30
56|8|UWK1|Tejasvi Singh|India|23|30
57|9|UFA1|Raj Limbani|India|21|30
58|9|UFA1|Akash Madhwal|India|32|30
59|9|UFA1|Sushant Mishra|India|25|30
60|9|UFA1|Ashok Sharma|India|23|30
61|9|UFA1|Simarjeet Singh|India|28|30
62|9|UFA1|Naman Tiwari|India|20|30
63|9|UFA1|Kartik Tyagi|India|25|30
64|10|USP1|Yash Raj Punja|India|20|30
65|10|USP1|Vignesh Puthur|India|25|30
66|10|USP1|Karn Sharma|India|38|50
67|10|USP1|Shivam Shukla|India|30|30
68|10|USP1|Kumar Kartikeya Singh|India|28|30
69|10|USP1|Prashant Solanki|India|26|30
70|10|USP1|Wahidullah Zadran|Afghanistan|18|30
71|11|BA2|Mayank Agarwal|India|35|75
72|11|BA2|Sediqullah Atal|Afghanistan|24|75
73|11|BA2|Ackeem Auguste|West Indies|22|75
74|11|BA2|Reeza Hendricks|South Africa|36|100
75|11|BA2|Pathum Nissanka|Sri Lanka|27|75
76|11|BA2|Tim Robinson|New Zealand|23|75
77|11|BA2|Steve Smith|Australia|36|200
78|11|BA2|Rahul Tripathi|India|35|75
79|12|AL2|Sean Abbott|Australia|34|200
80|12|AL2|Michael Bracewell|New Zealand|35|200
81|12|AL2|Ben Dwarshuis|Australia|31|100
82|12|AL2|Zak Foulkes|New Zealand|23|75
83|12|AL2|Jason Holder|West Indies|34|200
84|12|AL2|Daryl Mitchell|New Zealand|34|200
85|12|AL2|Daniel Sams|Australia|33|100
86|12|AL2|Dasun Shanaka|Sri Lanka|34|75
87|12|AL2|Matthew Short|Australia|30|150
88|13|WK2|Tom Banton|England|27|200
89|13|WK2|Jordan Cox|England|25|75
90|13|WK2|Shai Hope|West Indies|32|200
91|13|WK2|Josh Inglis|Australia|31|200
92|13|WK2|Ben McDermott|Australia|31|75
93|13|WK2|Kusal Mendis|Sri Lanka|31|75
94|13|WK2|Kusal Perera|Sri Lanka|35|100
95|13|WK2|Tim Seifert|New Zealand|31|150
96|14|FA2|Kyle Jamieson|New Zealand|31|200
97|14|FA2|Saqib Mahmood|England|29|150
98|14|FA2|Adam Milne|New Zealand|33|200
99|14|FA2|Lungi Ngidi|South Africa|30|200
100|14|FA2|Will O'Rourke|New Zealand|24|200
101|14|FA2|Mustafizur Rahman|Bangladesh|30|200
102|14|FA2|Chetan Sakariya|India|28|75
103|14|FA2|Kuldeep Sen|India|29|75
104|14|FA2|Umesh Yadav|India|38|150
105|15|SP2|Qais Ahmad|Afghanistan|25|75
106|15|SP2|Rishad Hossain|Bangladesh|23|75
107|15|SP2|Mohammad Waqar Salamkheil|Afghanistan|24|100
108|15|SP2|Vijayakanth Viyaskanth|Sri Lanka|24|75
109|16|UBA2|Ankit Kumar|India|22|30
110|16|UBA2|Rohan Kunnummal|India|27|30
111|16|UBA2|Danish Malewar|India|22|30
112|16|UBA2|Pukhraj Mann|India|24|30
113|16|UBA2|Salman Nizar|India|28|30
114|16|UBA2|Aman Rao|India|21|30
115|16|UBA2|Akshat Raghuwanshi|India|22|30
116|16|UBA2|Manan Vohra|India|32|30
117|17|UAL2|Yuvraj Chaudhary|India|24|30
118|17|UAL2|Satvik Deswal|India|19|30
119|17|UAL2|Aman Khan|India|29|30
120|17|UAL2|Darshan Nalkande|India|27|30
121|17|UAL2|Vicky Ostwal|India|23|30
122|17|UAL2|Sairaj Patil|India|29|30
123|17|UAL2|Suyash Prabhudessai|India|28|30
124|17|UAL2|Mayank Rawat|India|26|30
125|17|UAL2|Harsh Tyagi|India|26|30
126|17|UAL2|Mangesh Yadav|India|23|30
127|18|UWK2|Salil Arora|India|23|30
128|18|UWK2|Ricky Bhui|India|29|30
129|18|UWK2|Rahul Buddhi|India|28|30
130|18|UWK2|Saurav Chauhan|India|25|30
131|18|UWK2|Yashvardhan Dalal|India|20|30
132|18|UWK2|Abhishek Pathak|India|29|30
133|18|UWK2|Kunal Rathore|India|23|30
134|18|UWK2|Ravi Singh|India|24|30
135|19|UFA2|KM Asif|India|32|40
136|19|UFA2|Sakib Hussain|India|21|30
137|19|UFA2|Mohammad Izhar|India|22|30
138|19|UFA2|Vidwath Kaverappa|India|27|30
139|19|UFA2|Vijay Kumar|India|20|30
140|19|UFA2|Vidyadhar Patil|India|25|30
141|19|UFA2|PV Satyanarayana Raju|India|26|30
142|19|UFA2|Onkar Tarmale|India|23|30
143|19|UFA2|Prithvi Raj Yarra|India|28|30
144|20|USP2|Shubham Agrawal|India|32|40
145|20|USP2|Murugan Ashwin|India|35|30
146|20|USP2|Tejas Baroka|India|30|30
147|20|USP2|KC Cariappa|India|31|30
148|20|USP2|Kartik Chadha|India|22|30
149|20|USP2|Praveen Dubey|India|32|30
150|20|USP2|Mohit Rathee|India|27|30
151|20|USP2|Himanshu Sharma|India|27|30
152|20|USP2|Bailapudi Yeswanth|India|21|30
153|21|AL3|Rehan Ahmed|England|21|75
154|21|AL3|Cooper Connolly|Australia|22|200
155|21|AL3|Tom Curran|England|31|200
156|21|AL3|Bevon Jacobs|New Zealand|23|75
157|21|AL3|Dan Lawrence|England|28|200
158|21|AL3|George Linde|South Africa|34|100
159|21|AL3|Gulbadin Naib|Afghanistan|34|100
160|21|AL3|Will Sutherland|Australia|26|100
161|21|AL3|Beau Webster|Australia|32|125
162|22|FA3|Taskin Ahmed|Bangladesh|31|75
163|22|FA3|Richard Gleeson|England|38|75
164|22|FA3|Alzarri Joseph|West Indies|29|200
165|22|FA3|Shamar Joseph|West Indies|26|75
166|22|FA3|Riley Meredith|Australia|29|150
167|22|FA3|Jhye Richardson|Australia|29|150
168|22|FA3|Navdeep Saini|India|33|75
169|22|FA3|Naveen-ul-Haq|Afghanistan|26|200
170|22|FA3|Luke Wood|England|30|75
171|23|UBA3|Kunal Chandela|India|31|30
172|23|UBA3|Ayush Doseja|India|23|30
173|23|UBA3|Qamran Iqbal|India|24|30
174|23|UBA3|M Dheeraj Kumar|India|26|30
175|23|UBA3|Bhanu Pania|India|29|30
176|23|UBA3|Sahil Parakh|India|18|30
177|23|UBA3|Arsh Kabir Ranga|India|21|30
178|23|UBA3|Adarsh Singh|India|20|30
179|24|UAL3|Manoj Bhandage|India|27|30
180|24|UAL3|Mayank Dagar|India|29|30
181|24|UAL3|Raghav Goyal|India|24|30
182|24|UAL3|Manvanth Kumar|India|22|30
183|24|UAL3|Abid Mushtaq|India|29|30
184|24|UAL3|Jalaj Saxena|India|39|40
185|24|UAL3|Atit Sheth|India|30|30
186|24|UAL3|Hritik Shokeen|India|25|30
187|24|UAL3|Jagadeesha Suchith|India|32|30
188|24|UAL3|Tanay Thyagarajan|India|30|30
189|25|UWK3|Joe Clarke|England|29|50
190|25|UWK3|Connor Esterhuizen|South Africa|24|30
191|25|UWK3|Ajitesh Guruswamy|India|23|30
192|25|UWK3|Siddharth Joon|India|19|30
193|25|UWK3|Tom Moores|England|29|40
194|25|UWK3|Bipin Saurabh|India|26|30
195|25|UWK3|Vishnu Solanki|India|33|30
196|25|UWK3|Hardik Tamore|India|28|30
197|26|UFA3|Sayan Ghosh|India|33|30
198|26|UFA3|Money Grewal|India|25|30
199|26|UFA3|Arpit Guleria|India|28|30
200|26|UFA3|Sunil Kumar|India|28|30
201|26|UFA3|Tristan Luus|South Africa|20|30
202|26|UFA3|Divesh Sharma|India|24|30
203|26|UFA3|Abhilash Shetty|India|27|30
204|26|UFA3|Irfan Umair|India|29|30
205|26|UFA3|Kuldip Yadav|India|29|30
206|27|USP3|Manan Bhardwaj|India|22|30
207|27|USP3|Shreyas Chavan|India|22|30
208|27|USP3|Parikshit Dhanak|India|23|30
209|27|USP3|Chintal Gandhi|India|31|30
210|27|USP3|Dharmendrasinh Jadeja|India|35|30
211|27|USP3|Amit Kumar|India|23|30
212|27|USP3|Vishal Nishad|India|21|30
213|27|USP3|Saumy Pandey|India|21|30
214|27|USP3|Jhathavedh Subramanyan|India|26|30
215|28|AL4|Muhammad Abbas|New Zealand|22|75
216|28|AL4|Charith Asalanka|Sri Lanka|28|100
217|28|AL4|Roston Chase|West Indies|34|125
218|28|AL4|Liam Dawson|England|36|200
219|28|AL4|George Garton|England|28|75
220|28|AL4|Kyle Mayers|West Indies|33|125
221|28|AL4|Dwaine Pretorius|South Africa|37|100
222|28|AL4|Nathan Smith|New Zealand|27|75
223|28|AL4|Dunith Wellalage|Sri Lanka|23|75
224|29|FA4|Jason Behrendorff|Australia|35|150
225|29|FA4|Tanzim Hasan Sakib|Bangladesh|23|75
226|29|FA4|Matthew Potts|England|27|75
227|29|FA4|Nahid Rana|Bangladesh|23|75
228|29|FA4|Olly Stone|England|32|125
229|29|FA4|Josh Tongue|England|28|100
230|29|FA4|Sandeep Warrier|India|35|75
231|30|UBA4|Sachin Dhas|India|21|30
232|30|UBA4|Miles Hammond|India|30|30
233|30|UBA4|Ahammed Imran|India|19|30
234|30|UBA4|Vishvarajsinh Jadeja|India|27|30
235|30|UBA4|Ayaz Khan|India|23|30
236|30|UBA4|Daniel Lategan|England|19|30
237|30|UBA4|Siddhant Rana|India|25|30
238|30|UBA4|Aaron Varghese|India|19|30
239|31|UAL4|Atharva Ankolekar|India|25|30
240|31|UAL4|Abdul Bazith|India|27|30
241|31|UAL4|Karan Lal|India|25|30
242|31|UAL4|Shams Mulani|India|29|30
243|31|UAL4|Ripal Patel|India|30|30
244|31|UAL4|Prince Rai|India|26|30
245|31|UAL4|Vivrant Sharma|India|26|30
246|31|UAL4|Utkarsh Singh|India|27|30
247|31|UAL4|Ayush Vartak|India|21|30
248|31|UAL4|Sanjay Yadav|India|30|30
249|32|UFA4|Sayed Irfan Aftab|India|22|30
250|32|UFA4|Esakkimuthu Ayyakutti|India|24|30
251|32|UFA4|Praful Hinge|India|24|30
252|32|UFA4|Pankaj Jaswal|India|30|30
253|32|UFA4|Kulwant Khejroliya|India|34|30
254|32|UFA4|Ravi Kumar|India|22|30
255|32|UFA4|Rajan Kumar|India|29|30
256|32|UFA4|Safvan Patel|India|27|30
257|32|UFA4|Ishan Porel|India|27|30
258|33|USP4|Purav Agarwal|India|22|30
259|33|USP4|Jikku Bright|India|29|30
260|33|USP4|Yash Dicholkar|India|29|30
261|33|USP4|Arab Gul|Afghanistan|20|40
262|33|USP4|Rakibul Hasan|Bangladesh|23|30
263|33|USP4|Traveen Mathew|Sri Lanka|21|30
264|33|USP4|Naman Pushpak|India|19|30
265|33|USP4|Izaz Sawariya|India|20|30
266|33|USP4|Roshan Wagshare|India|22|30
267|34|FA5|Wes Agar|Australia|29|75
268|34|FA5|Binura Fernando|Sri Lanka|30|75
269|34|FA5|Shoriful Islam|Bangladesh|24|75
270|34|FA5|Josh Little|Ireland|26|75
271|34|FA5|Obed McCoy|West Indies|29|75
272|34|FA5|Billy Stanlake|Australia|31|75
273|35|UAL5|RS Ambrish|India|18|30
274|35|UAL5|Nikhil Chaudhary|India|29|40
275|35|UAL5|Krains Fuletra|India|21|30
276|35|UAL5|Macneil Noronha|India|24|30
277|35|UAL5|R Rajkumar|India|32|30
278|35|UAL5|Ninad Rathva|India|27|30
279|35|UAL5|Sunny Sandhu|India|22|30
280|35|UAL5|Shivalik Sharma|India|27|30
281|35|UAL5|Siddharth Yadav|India|22|30
282|35|UAL5|R Sonu Yadav|India|26|30
283|36|UFA5|Waseem Khanday|India|26|30
284|36|UFA5|Atif Mushtaq|India|23|30
285|36|UFA5|Atal Rai|India|26|30
286|36|UFA5|C Rakshann Readdi|India|25|30
287|36|UFA5|Manish Reddy|India|27|30
288|36|UFA5|Nishanth Saranu|India|21|30
289|36|UFA5|Deependra Singh|India|20|30
290|36|UFA5|Rajat Verma|India|28|30
291|36|UFA5|Rohit Yadav|India|26|30
292|37|UAL6|Emanjot Chahal|India|21|30
293|37|UAL6|Shubhang Hegde|India|25|30
294|37|UAL6|Bal Krishna|India|27|30
295|37|UAL6|Vihaan Malhotra|India|19|30
296|37|UAL6|Khilan Patel|India|19|30
297|37|UAL6|Delano Potgieter|South Africa|29|30
298|37|UAL6|Hardik Raj|India|20|30
299|37|UAL6|Sarthak Ranjan|India|29|30
300|37|UAL6|Parth Rekhade|India|26|30
301|37|UAL6|Tiaan van Vuuren|South Africa|24|30
302|38|UFA6|Shreevatsha Acharya|India|24|30
303|38|UFA6|Sadek Hussain|India|24|30
304|38|UFA6|Shubham Kapse|India|31|30
305|38|UFA6|Aaqib Khan|India|22|30
306|38|UFA6|Sabir Khan|India|25|30
307|38|UFA6|Bayanda Majola|South Africa|19|30
308|38|UFA6|Srihari Nair|India|23|30
309|38|UFA6|Brijesh Sharma|India|27|30
310|38|UFA6|Aman Shekhawat|India|25|30
311|39|UAL7|Himanshu Bisht|India|29|30
312|39|UAL7|Shreyan Chakraborty|India|29|30
313|39|UAL7|Kanishk Chouhan|India|19|30
314|39|UAL7|Mayank Gusain|India|24|30
315|39|UAL7|Akash Pugazhanthi|India|22|30
316|39|UAL7|Abhimanyusingh Rajput|India|27|30
317|39|UAL7|Shubham Rana|India|19|30
318|39|UAL7|Arpit Rana|India|22|30
319|39|UAL7|Maramreddy Reddy|India|23|30
320|39|UAL7|Sagar Solanki|India|25|30
321|40|UAL8|Aryaman Singh Dhaliwal|India|23|30
322|40|UAL8|Daksh Kamra|India|23|30
323|40|UAL8|Vishal Mandwal|India|29|30
324|40|UAL8|Arfaz Mohammad|India|24|30
325|40|UAL8|Hemang Patel|India|27|30
326|40|UAL8|Mridul Surroch|India|22|30
327|40|UAL8|Anuj Thakral|India|23|30
328|40|UAL8|Parth Vats|India|22|30
329|40|UAL8|Lalit Yadav|India|29|30
330|40|UAL8|Nitin Sai Yadav|India|21|30
331|41|UAL9|Krish Bhagat|India|21|30
332|41|UAL9|Prerit Dutta|India|27|30
333|41|UAL9|Sammar Gajjar|India|22|30
334|41|UAL9|Nasir Lone|India|28|30
335|41|UAL9|Ishan Mulchandani|India|26|30
336|41|UAL9|Akhil Scaria|India|27|30
337|41|UAL9|Muhammed Sharafuddeen|India|31|30
338|41|UAL9|K Ajay Singh|India|32|30
339|41|UAL9|Ritik Tada|India|23|30
340|41|UAL9|Luckyrajsinh Vaghela|India|23|30
341|42|UAL10|Mohamed Ali|India|21|30
342|42|UAL10|Madhav Bajaj|India|25|30
343|42|UAL10|Akshu Bajwa|India|20|30
344|42|UAL10|Varun Raj Singh Bisht|India|22|30
345|42|UAL10|Rishabh Chauhan|India|26|30
346|42|UAL10|Jack Edwards|Australia|25|50
347|42|UAL10|Dian Forrester|South Africa|25|30
348|42|UAL10|Dhurmil Matkar|India|29|30
349|42|UAL10|Shiva Singh|India|26|30
350|42|UAL10|Parikshit Valsangkar|India|31|30
351|42|UAL10|Manisankar Murasingh|India|33|30
352|42|UAL10|Virandeep Singh|Malaysia|27|30
353|42|UAL10|Chama Milind|India|31|30
354|25|UWK3|KL Shrijith|India|29|30
355|28|AL4|Eathan Bosch|South Africa|27|75
356|28|AL4|Chris Green|Australia|32|75
357|30|UBA4|Swastik Chikara|India|20|30
358|30|UBA4|Rahul Raj Namala|India|25|30
359|30|UBA4|Virat Singh|India|28|30`;

// What actually happened in Abu Dhabi: srNo -> [team, price(lakh)]
export const REAL_SOLD = {
  3:['KKR',2520],4:['CSK',75],5:['DC',200],6:['DC',75],8:['LSG',200],10:['RCB',700],11:['SRH',1300],13:['KKR',200],14:['KKR',200],
  17:['MI',100],18:['DC',200],22:['KKR',100],23:['RCB',200],25:['CSK',200],27:['SRH',75],28:['LSG',200],29:['KKR',1800],30:['RR',720],
  31:['CSK',520],32:['CSK',200],41:['DC',840],44:['SRH',30],50:['CSK',1420],53:['LSG',260],55:['CSK',1420],56:['KKR',300],59:['RR',90],
  60:['GT',90],62:['LSG',100],63:['KKR',30],64:['RR',30],65:['RR',30],69:['KKR',30],75:['DC',400],78:['KKR',75],81:['PBKS',440],
  82:['CSK',75],83:['GT',700],87:['CSK',150],88:['GT',200],89:['RCB',75],91:['LSG',860],95:['KKR',150],96:['DC',200],98:['RR',240],
  99:['DC',200],101:['KKR',920],103:['RR',75],111:['MI',30],114:['RR',30],115:['LSG',220],118:['RCB',30],119:['CSK',40],121:['RCB',30],
  124:['MI',30],126:['RCB',520],127:['SRH',150],134:['RR',95],136:['SRH',30],137:['MI',30],142:['SRH',30],143:['GT',30],149:['PBKS',30],
  154:['PBKS',300],170:['GT',75],176:['DC',30],211:['SRH',30],212:['PBKS',30],239:['MI',30],251:['SRH',30],275:['SRH',30],295:['RCB',30],
  299:['KKR',30],309:['RR',30],313:['RCB',30],322:['KKR',30],346:['SRH',300],
};

const ROLE_FROM_CODE = { BA: 'BAT', AL: 'AR', WK: 'WK', FA: 'PACE', SP: 'SPIN' };
const SET_NAMES = { BA: 'Batters', AL: 'All-rounders', WK: 'Wicketkeepers', FA: 'Fast bowlers', SP: 'Spinners' };

export const POOL = POOL_RAW.split('\n').map((line) => {
  const [sr, set, code, name, country, age, base] = line.split('|');
  const uncapped = code.startsWith('U');
  const key = code.replace(/^U/, '').replace(/\d+$/, '');
  return {
    id: 'p' + sr,
    sr: +sr,
    set: +set,
    setCode: code,
    setName: (uncapped ? 'Uncapped ' + SET_NAMES[key].toLowerCase() : 'Capped ' + SET_NAMES[key].toLowerCase()) + ' ' + code.match(/\d+$/)[0],
    name,
    country,
    age: +age,
    base: +base,
    role: ROLE_FROM_CODE[key],
    capped: !uncapped,
    overseas: country !== 'India',
  };
}).sort((a, b) => a.set - b.set || a.sr - b.sr);

// IPL 2026 season numbers for players who appeared on published leaderboards.
// [matches, runs, strikeRate, wickets, economy, overs] — null where a figure wasn't published.
export const STATS_2026 = {
  'Vaibhav Sooryavanshi':[16,776,237.31,0,null,0],'Shubman Gill':[16,732,163.03,0,null,0],'Sai Sudharsan':[17,722,157.99,0,null,0],
  'Virat Kohli':[16,675,165.85,0,null,0],'Heinrich Klaasen':[15,624,160,0,null,0],'Ishan Kishan':[15,602,182.42,0,null,0],
  'KL Rahul':[14,593,174.41,0,null,0],'Abhishek Sharma':[15,563,204.73,0,null,0],'Mitchell Marsh':[13,563,163.19,0,null,0],
  'Jos Buttler':[17,526,152.46,0,null,0],'Dhruv Jurel':[16,515,154.65,0,null,0],'Prabhsimran Singh':[14,510,168.87,0,null,0],
  'Rajat Patidar':[15,501,192.69,0,null,0],'Shreyas Iyer':[14,498,168.81,0,null,0],'Cooper Connolly':[14,491,163.12,0,null,0],
  'Sanju Samson':[14,477,165.63,0,null,0],'Devdutt Padikkal':[16,464,168.73,0,null,0],'Ryan Rickelton':[12,448,186.67,0,null,0],
  'Yashasvi Jaiswal':[16,427,152.5,0,null,0],'Angkrish Raghuvanshi':[13,422,146.53,0,null,0],'Travis Head':[15,410,null,1,7,1],
  'Washington Sundar':[17,377,null,0,null,0],'Priyansh Arya':[13,364,211.63,0,null,0],'Finn Allen':[11,349,214.11,0,null,0],
  'Tilak Varma':[null,359,null,0,null,0],'Ruturaj Gaikwad':[null,337,null,0,null,0],'Ajinkya Rahane':[null,335,null,0,null,0],
  'Cameron Green':[null,322,null,0,null,0],'Naman Dhir':[null,318,null,0,null,0],'Donovan Ferreira':[15,317,null,0,null,0],
  'Rishabh Pant':[null,312,null,0,null,0],'Riyan Parag':[14,309,null,2,null,4],'Tim David':[16,305,188.27,0,null,0],
  'Nitish Kumar Reddy':[null,302,null,0,null,0],'Rinku Singh':[14,295,null,0,null,0],'Kartik Sharma':[null,295,null,0,null,0],
  'Rohit Sharma':[null,283,null,0,null,0],'Pathum Nissanka':[null,278,null,0,null,0],'Tristan Stubbs':[null,275,null,0,null,0],
  'Shivam Dube':[null,270,null,0,null,0],'Suryakumar Yadav':[null,270,null,0,null,0],'Ravindra Jadeja':[14,266,null,10,8.39,33],
  'Josh Inglis':[5,266,186.01,0,null,0],'Sameer Rizvi':[null,252,null,0,null,0],'Nicholas Pooran':[null,234,null,0,null,0],
  'Aiden Markram':[null,231,null,0,null,0],'Krunal Pandya':[16,226,null,14,8.42,50.3],'Nitish Rana':[null,225,null,0,null,0],
  'Marcus Stoinis':[null,216,null,0,null,0],'Venkatesh Iyer':[7,209,186.61,0,null,0],'Ayush Mhatre':[null,201,null,0,null,0],
  'Shashank Singh':[12,132,188.57,4,8.8,10],'Quinton de Kock':[3,132,null,0,null,0],'Urvil Patel':[7,129,201.56,0,null,0],
  'Prashant Veer':[6,90,null,0,null,0],'Azmatullah Omarzai':[3,52,192.59,0,null,0],'Xavier Bartlett':[9,29,223.08,5,null,0],
  'Kagiso Rabada':[17,0,null,29,9.68,64.4],'Bhuvneshwar Kumar':[16,0,null,28,7.95,63],'Jofra Archer':[16,0,null,25,9.32,60],
  'Rashid Khan':[17,0,null,21,9.08,56.5],'Anshul Kamboj':[14,58,null,21,10.53,50.2],'Eshan Malinga':[15,0,null,20,9.33,54.2],
  'Mohammed Siraj':[17,0,null,19,9.06,62],'Rasikh Salam':[12,0,null,19,9.46,42.5],'Kartik Tyagi':[14,0,null,18,9.76,51],
  'Jason Holder':[11,0,null,17,7.57,38.2],'Prince Yadav':[14,0,null,16,8.83,52],'Prasidh Krishna':[12,0,null,16,10.44,39],
  'Sunil Narine':[13,0,null,15,6.65,51],'Sakib Hussain':[11,0,null,15,9.45,42],'Josh Hazlewood':[13,0,null,15,9.59,51.3],
  'Allah Ghazanfar':[11,0,null,15,10.02,38.5],'Jamie Overton':[10,0,null,14,8.89,28],'Brijesh Sharma':[13,0,null,14,9.89,45.3],
  'Nandre Burger':[13,0,null,14,10.11,43.3],'Praful Hinge':[7,0,null,14,11.73,26],'Arshdeep Singh':[null,0,null,14,null,0],
  'Noor Ahmad':[14,0,null,13,8.39,51],'Lungi Ngidi':[12,0,null,13,8.23,41.2],'Corbin Bosch':[6,50,null,12,9.67,20.1],
  'Shardul Thakur':[9,0,null,12,12.27,22],'Mohammed Shami':[null,0,null,12,null,0],'Yuzvendra Chahal':[null,0,null,12,null,0],
  'Axar Patel':[14,0,null,11,8.18,44],'Mitchell Starc':[6,0,null,11,10.18,22],'Mohsin Khan':[7,0,null,11,8.14,28],
  'Varun Chakravarthy':[11,0,null,11,8.78,41],'Vaibhav Arora':[null,0,null,11,null,0],'Ravi Bishnoi':[null,0,null,11,null,0],
  'Kuldeep Yadav':[null,0,null,10,null,0],'Shivang Kumar':[13,0,null,9,9.61,39],'Anukul Roy':[null,0,null,9,null,0],
  'Marco Jansen':[null,0,null,9,null,0],'Vijaykumar Vyshak':[null,0,null,9,null,0],'Suyash Sharma':[null,0,null,9,9.2,0],
  'Akeal Hosein':[7,0,null,8,8.03,24.4],'Deepak Chahar':[null,0,null,8,null,0],'Ashwani Kumar':[3,0,null,6,10.2,10],
  'Mukesh Kumar':[null,0,null,6,null,0],'Manimaran Siddharth':[null,0,null,6,null,0],'Avesh Khan':[null,0,null,6,null,0],
  'Jasprit Bumrah':[13,0,null,4,8.37,49],'Khaleel Ahmed':[5,0,null,2,8.67,16.5],'Madhav Tiwari':[3,18,225,4,8.7,10],
  'Akash Singh':[2,0,null,4,null,7],'Harpreet Brar':[2,0,null,2,7.5,8],'Raghu Sharma':[6,0,null,1,8.67,15],
  'Ramakrishna Ghosh':[1,0,null,1,8,3],'Auqib Nabi':[5,14,350,0,null,0],'Arshad Khan':[8,23,209.09,0,null,0],
  'Trent Boult':[5,8,200,0,null,0],'Ravi Singh':[1,4,200,0,null,0],'Vishnu Vinod':[1,15,187.5,0,null,0],
};

export const STATS_SOURCE_NOTE = 'IPL 2026 season figures from published leaderboards (CricTracker stats tables and Wikipedia team-season pages). Players outside those leaderboards are scored as minor contributors.';
