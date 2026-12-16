// Dependency-free content moderation + sentiment intelligence.
//
// This module is the "AI brain" of Whisper. It is a rule-based natural-language
// engine (no network calls, no native modules) that understands:
//   * a large sentiment lexicon (general, education, workplace, product, Hinglish)
//   * multi-word phrases and idioms ("waste of time", "could be better", "top notch")
//   * negation ("not good", "never boring", "no issues", "lack of clarity")
//   * intensifiers / softeners ("extremely good", "slightly slow")
//   * contrast ("great content but terrible audio") and concessions ("although...")
//   * sarcasm patterns, emphasis (CAPS, !!!), emoji, emoticons and star ratings
//   * multi-sentence feedback, including mixed feedback
//   * obfuscated profanity (f*ck, sh1t, f u c k, fuuuck), slurs, threats and
//     direct personal attacks, in English, Hinglish and a few other languages
//
// Public API (unchanged): isMeaningfulText, containsProfanity, scoreSentiment,
// sanitizePlainText.

/* ========================================================================== *
 *  1. SENTIMENT LEXICON
 * ========================================================================== */

const LEX = Object.create(null); // single words -> valence (-4 .. +4)
const PHRASES = new Map(); // first token -> [{ tokens, score, noContrast }]

function addWords(score, words) {
  for (const raw of words.trim().split(/\s+/)) {
    if (raw.includes("_")) {
      const tokens = tokenizeRaw(raw.replace(/_/g, " "));
      const entry = { tokens, score };
      const list = PHRASES.get(tokens[0]) || [];
      list.push(entry);
      PHRASES.set(tokens[0], list);
    } else {
      LEX[raw] = score;
    }
  }
}

// ---- Positive: very strong ------------------------------------------------
addWords(3.6, `
  outstanding superb phenomenal exceptional flawless magnificent spectacular
  stellar masterpiece mindblowing extraordinary sublime immaculate impeccable
  unmatched unparalleled legendary epic remarkable marvellous marvelous
  world_class best_ever life_changing life_saver lifesaver game_changer
  top_notch second_to_none out_of_this_world a_must mind_blowing
  blown_away knocked_it_out_of_the_park exceeded_my_expectations
  exceeded_expectations beyond_expectations five_star 5_star
`);
addWords(3.2, `
  amazing awesome fantastic excellent wonderful brilliant terrific fabulous
  splendid love loved adore adored loving incredible stunning breathtaking
  fantabulous bestest unbelievable_quality
  best perfect perfectly phenomenally fan_favorite
`);
addWords(2.7, `
  great impressive delightful inspiring inspirational enjoyable engaging
  fascinating captivating gripping thrilling gorgeous beautiful lovely
  superior stimulating motivating motivational uplifting empowering refreshing
  thoughtful considerate attentive passionate dedicated committed talented
  gifted skilled skillful expert masterful polished slick seamless effortless
  rewarding fulfilling enlightening eyeopening eye_opening thought_provoking
  well_done well_organized well_structured well_planned well_prepared
  well_presented well_explained well_delivered well_executed well_paced
  well_managed well_run well_designed well_written well_thought_out
  well_organised well_structured well_taught well_handled
  hats_off thumbs_up good_job great_job nice_job keep_it_up spot_on
  right_on_point on_point on_the_money
`);
// ---- Positive: moderate ---------------------------------------------------
addWords(2.1, `
  good nice helpful useful insightful informative valuable effective efficient
  professional knowledgeable organized organised clear concise crisp
  interesting entertaining fun funny pleasant friendly kind warm welcoming
  supportive cooperative collaborative approachable responsive reliable
  trustworthy honest transparent fair respectful courteous polite patient
  generous caring understanding encouraging positive optimistic
  happy glad pleased delighted satisfied content thrilled excited grateful
  thankful appreciative appreciated appreciate thank thanks thankyou
  recommend recommended recommending recommendable
  worth worthwhile beneficial productive fruitful practical relevant
  engaged interactive immersive hands_on handson memorable unforgettable
  innovative creative original fresh inventive smart clever intelligent wise
  strong solid sturdy robust reliable stable smooth fluid snappy responsive
  fast_paced quick_response timely prompt punctual
  intuitive user_friendly easy_to_use easy_to_follow easy_to_understand
  easy_to_navigate easy_going accessible comfortable cozy convenient
  clean tidy neat sharp vivid bright colorful
  success successful win winning winner victory triumph
  improved improving progress progressive growth growing
  better enhanced upgraded optimized optimised refined
  superbly wonderfully beautifully brilliantly excellently
  can_not_complain cant_complain can_not_fault no_complaints no_complaint
  can_not_wait cant_wait looking_forward look_forward looking_forward_to
  would_recommend highly_recommend must_see must_have must_try must_read
  worth_it worth_every_penny worth_the_money worth_the_time value_for_money
  made_my_day made_sense makes_sense making_sense
  good_vibes great_vibes good_energy great_energy
  keep_up_the_good_work keep_up_the_great_work well_deserved
  hit_the_spot nailed_it killed_it crushed_it rocked slayed
  top_class first_class high_quality top_quality
  lot_of_value great_value good_value
  no_doubt without_a_doubt without_doubt
  better_than_expected better_than_i_expected
  big_improvement great_improvement huge_improvement
  step_in_the_right_direction right_direction
  clear_and_concise clear_and_simple
  hard_working hardworking
  wish_you_all_the_best all_the_best good_luck best_wishes
`);
addWords(1.6, `
  like liked likes liking enjoy enjoyed enjoys enjoying
  fine_work nice_work pretty_good
  decent solid_work helpful_tips
  cool neat handy comfy lively upbeat cheerful cheery bubbly
  favorite favourite favorites favourites fav
  praise praised admire admired respect respected
  win_win legit authentic genuine sincere
  organized_well explained_well
  works work_well works_well worked_well working_well
  clarity clearer cleaner simpler simple easy easier ease
  depth depth_of_knowledge in_depth indepth detailed thorough comprehensive
  structured structure flow flowing balanced engaging_content
  valuable_insights new_perspective fresh_perspective
  informative_session knowledgeable_speaker
  bravo kudos congrats congratulations cheers
  superstar rockstar champion hero gem treasure
  luck lucky fortunate blessed blessing
  helped helping helps help assist assisted assistance
  learned learnt learning insight insights takeaway takeaways
  motivation motivated inspiration inspired
  agree agreed support supported
  accurate precise consistent reasonable affordable
  yes yay yes_please woohoo hooray hurray
  worthy deserve deserved
  fresh_air breath_of_fresh_air
  smoothly easily quickly
  peace peaceful calm relaxed relaxing soothing
  health healthy safe secure
  good_thing good_things great_thing great_things
  more_of_this
  ten_out_of_ten
  well_worth
`);
addWords(1.1, `
  okay_good pretty_decent not_too_bad fairly_good
  satisfactory acceptable adequate sufficient suitable
  ok_good nicely nicer
  usable workable manageable tolerable bearable passable
  improvement
`);
addWords(0.5, `
  well fine decent_enough fair ok okay alright all_right okey okie k
`);
addWords(1.1, `
  not_bad not_too_bad not_that_bad not_so_bad
`);
addWords(3.0, `
  invaluable unbeatable inspire inspires amazed amazes exciting impressed
  impresses pleasing satisfying
`);
addWords(2.0, `
  satisfy welcomed motivate motivates engage engages delight delights
  appealing attractive stylish elegant classy
`);

// ---- Negative: very strong ------------------------------------------------
addWords(-3.6, `
  worst horrible horrendous horrific atrocious abysmal appalling dreadful
  disastrous catastrophic nightmare nightmarish unbearable intolerable
  despicable detestable abhorrent vile revolting disgusting repulsive
  pathetic garbage trash rubbish junk scam fraud fake rip_off ripoff
  hell_on_earth worst_ever absolute_worst waste_of_time waste_of_money
  waste_of_effort waste_of_energy waste_of_resources complete_waste
  total_waste utter_waste huge_waste big_waste
  disgrace disgraceful shameful outrageous unacceptable inexcusable
  hate hated hates hating loathe loathed despise despised detest detested
  one_star 1_star zero_stars no_stars
  never_again never_coming_back wont_be_back will_not_be_back
  not_worth_it not_worth_the_time not_worth_the_money not_worth_a_penny
  complete_joke total_joke bad_joke
  bottom_of_the_barrel
`);
addWords(-3.0, `
  terrible awful dire miserable wretched deplorable lousy dismal
  useless worthless hopeless pointless meaningless senseless
  incompetent clueless inept inadequate unprofessional unqualified
  insulting offensive abusive toxic hostile aggressive harassing harassment
  discriminatory discrimination biased prejudiced racist sexist bigoted
  corrupt dishonest deceitful deceptive misleading manipulative
  nauseating sickening infuriating enraging maddening exasperating
  furious livid outraged enraged
  frustrating frustrated frustration irritating irritated infuriated
  disappointing disappointed disappointment dissatisfied unsatisfied
  unsatisfactory subpar sub_par substandard
  horrid ghastly gruesome grim bleak
  failure failed failing fail fiasco debacle flop flopped
  mess messy chaos chaotic shambles shambolic mayhem
  disorganized disorganised unorganized unorganised
  unreliable unresponsive unhelpful uncooperative unsupportive
  disrespectful disrespected humiliating humiliated humiliation
  degrading demeaning belittling patronizing patronising condescending
  insufferable intolerable
  zero_stars
  thumbs_down thumb_down
  out_of_touch out_of_control
  total_disaster complete_disaster utter_disaster
  big_mistake huge_mistake
  piece_of_junk piece_of_garbage piece_of_trash
  complete_mess total_mess utter_mess
  went_wrong gone_wrong going_wrong
  let_me_down let_us_down let_down letdown
  lost_interest lost_my_interest
  gave_up give_up giving_up
`);
// ---- Negative: moderate ---------------------------------------------------
addWords(-2.3, `
  bad boring dull tedious monotonous repetitive stale lifeless uninspiring
  uninteresting unengaging unengaged lame bland dry soulless
  confusing confused confuse confuses confusion unclear vague ambiguous
  muddled convoluted complicated complex_to_follow
  poor poorly weak weakness weaker faulty flawed defective broken
  slow slowly sluggish laggy lag lags laggier glitchy glitch glitches buggy
  crash crashed crashes crashing freeze freezes frozen froze hang hangs
  bug bugs bugged
  rude impolite arrogant selfish ignorant dismissive rigid stubborn
  annoying annoyed annoy annoys irritate irritates
  waste wasted wasting wastes
  disappoint disappoints
  regret regrets regretted regretful
  sad unhappy upset depressed depressing gloomy
  stress stressed stressful overwhelmed overwhelming exhausting exhausted
  tiring tired fatigued burnout burnt_out burned_out
  unfair unjust inequitable unequal
  unfortunately sadly regrettably
  sucks sucked sucking suck
  crap crappy craps
  rubbish_content
  sloppy careless negligent lazy irresponsible unprepared unprofessionally
  inaudible unreadable illegible unintelligible
  outdated obsolete irrelevant redundant pointless_session
  overpriced overrated overhyped
  disorient disoriented
  clunky awkward cumbersome unwieldy tedious_process
  lacking lacks lack lacked
  inconsistent unstable unpredictable erratic
  insecure unsafe dangerous risky hazardous
  complaint complaints complain complained complaining
  criticism criticize criticise criticised criticized
  blame blamed blaming
  ignored ignoring ignore ignores neglected neglect
  mistake mistakes mistaken error errors wrong incorrect inaccurate
  fault faulty faults
  harsh brutal cruel savage ruthless
  cold distant detached uncaring indifferent apathetic
  noisy loud_noise cramped crowded stuffy smelly dirty filthy unclean
  stuck stuck_in
  underwhelming underwhelmed unimpressive unimpressed unremarkable
  forgettable mediocre
  tough_luck
  not_helpful not_useful not_good not_great not_clear not_worth
  no_good no_use no_help
  hard_to_follow hard_to_understand hard_to_hear hard_to_read hard_to_see
  difficult_to_follow difficult_to_understand difficult_to_hear
  tough_to_follow tough_to_understand
  over_my_head went_over_my_head goes_over_my_head
  too_fast too_slow too_long too_short too_much too_little too_loud
  too_quiet too_hard too_difficult too_complicated too_basic
  too_advanced too_boring too_crowded too_expensive too_late
  too_many_slides too_many_ads too_much_text too_much_theory
  too_theoretical too_technical too_rushed
  not_enough not_enough_time not_enough_examples not_enough_practice
  not_enough_depth not_enough_detail not_enough_details
  nothing_new nothing_special nothing_great nothing_interesting
  fell_short falls_short fall_short
  way_too
  doesnt_work does_not_work not_working stopped_working
  didnt_work did_not_work
  need_improvement needs_improvement needs_work need_work
  could_be_better can_be_better should_be_better could_have_been_better
  could_have_been_much_better
  do_better should_do_better must_do_better
  be_better make_it_better make_things_better make_this_better
  not_up_to_the_mark not_up_to_par below_par below_average
  below_expectations below_my_expectations
  less_than_expected worse_than_expected
  left_a_lot_to_be_desired leaves_a_lot_to_be_desired
  leaves_much_to_be_desired
  could_not_hear can_not_hear couldnt_hear cant_hear
  could_not_understand cant_understand couldnt_understand
  could_not_follow cant_follow couldnt_follow
  fed_up sick_of tired_of fed_up_with
  oh_great oh_wonderful oh_perfect oh_fantastic oh_nice oh_wow_great
  yeah_right sure_great great_another real_genius
  thanks_for_nothing thank_you_for_nothing
  what_a_joke what_a_waste what_a_mess what_a_disaster
  so_called
  big_disappointment major_disappointment huge_disappointment
  total_letdown
  not_impressed not_satisfied not_happy not_pleased
  not_recommended not_recommend
  do_not_recommend dont_recommend would_not_recommend wouldnt_recommend
  no_thanks
`);
addWords(-1.7, `
  hard difficult tough challenging struggle struggled struggling struggles
  worse worsen worsened worsening declining decline declined deteriorate
  late later delay delayed delays delaying postponed cancelled canceled
  rushed hurried hasty cramped_schedule
  lengthy lengthier lengthily dragged drag drags dragging prolonged
  long_winded longwinded wordy verbose rambling ramble rambled
  distracting distracted distraction distractions interrupted interruption
  interruptions disturbing disturbed disturbance
  skip skipped skipping miss missed missing absent absence
  expensive costly pricey overcharged
  limited limit limitation limitations restricted restriction
  shallow superficial surface_level basic simplistic generic
  unclear_instructions
  unnecessary needless excessive excess
  inconvenient inconvenience inconveniences
  uncomfortable uncomfortably unpleasant unwelcoming unfriendly
  unattractive ugly cluttered clutter
  uneven unbalanced unstructured unplanned unscheduled
  insufficient incomplete unfinished half_baked halfbaked
  sceptical skeptical doubtful doubt doubts suspicious
  anxious anxiety nervous worried worry worries worrying afraid fear scared
  lonely isolated excluded left_out
  guilty ashamed embarrassed embarrassing embarrassment
  pressure pressured pressurized micromanage micromanaged micromanaging
  overworked overload overloaded underpaid underpay underappreciated
  undervalued unrecognized unrecognised
  demotivated demotivating discouraged discouraging
  uninformed uninformative unhelpfulness
  sceptic
  meh whatever blah ugh yuck eww ew bleh bah
  problem problems problematic issue issues trouble troubles troublesome
  obstacle obstacles barrier barriers hurdle hurdles
  drawback drawbacks downside downsides shortcoming shortcomings
  disadvantage disadvantages weak_point weak_points
  gap gaps missing_piece
  concern concerns concerned
  not_ideal
  boring_part
  weakest
  nope nah no_way
  unhappy_with
  stuck_at
  hard_time rough_time bad_time tough_time
  hard_to
  should_have shouldve should_have_been
  i_wish wish_there_was wish_there_were wish_it_was wish_they_had
  if_only too_bad what_a_shame shame pity pitiful
  room_for_improvement areas_to_improve area_to_improve areas_for_improvement
  could_improve can_improve should_improve must_improve
  improve_on improve_upon needs_more need_more needs_to need_to
  has_to_improve have_to_improve
  to_be_improved
  fix fixes fixing needs_fixing needs_to_be_fixed
  bit_disappointed bit_boring
  slightly_disappointed
  unfair_treatment
  no_clarity no_structure no_agenda no_direction no_focus
  lack_of lack_of_clarity lack_of_structure
`);
addWords(-1.1, `
  improve improvements improving_on
  dislike disliked dislikes disliking
  skeptic skipped_it
  average so_so so_so_session meh_session
  below_standard
  lackluster lacklustre
  dated old_fashioned oldfashioned
  noise
  chilly cold_room
  tiresome
  plain
  stale_content
  could_use
  somewhat_lacking
  small_issue minor_issue minor_issues minor_problem minor_problems
`);
addWords(-0.5, `
  hmm hmmm umm um
  slightly_lacking
`);
addWords(-0.3, `
  would_love_to_see would_like_to_see would_love_more would_like_more
  would_love_to_have would_like_to_have
`);

// ---- Hinglish -------------------------------------------------------------
addWords(3.0, `
  zabardast zabardasth lajawab lajawaab behtareen behtarin kamaal kamal
  shandar shaandar jhakaas jhakkas umda uttam bemisaal
  mast_hai bohot_badhiya bahut_badhiya ekdum_mast
`);
addWords(2.3, `
  badhiya badiya badhia mast mazedaar mazedar sahi accha acha achha achchha
  bahut_accha bohot_accha bahut_acha bohot_acha acchi achhi acchha
  pasand pasandida khoobsurat sundar maza mazaa maja
  dhanyavaad dhanyawad shukriya shukria
  aasan asaan
`);
addWords(-2.6, `
  bakwas bakwaas bakvas bekar bekaar bekaaar ghatiya ghatia faltu
  kharab kharaab bura buri wahiyat wahiyaat kachra kachda barbaad barbad
  nalayak nikamma nikamme bewakoof bewakuf ganda gandi dhokha dhoka
  time_barbaad time_waste timepass
  bore boring_hai
  jhooth jhootha
  zero_hai
`);

// ---- Supplementary vocabulary (domain coverage: events, food, venues, work, support) ----
addWords(3.2, `
  masterclass godsend dream_come_true gold_standard legend legendary_status
  could_not_be_happier could_not_be_better could_not_have_asked_for_more
  could_not_have_asked_for_better could_not_ask_for_more could_not_ask_for_better
  can_not_be_happier can_not_be_better can_not_ask_for_more can_not_ask_for_better
  couldnt_be_happier couldnt_be_better
  like_a_boss made_everything_click made_it_click
`);
addWords(2.6, `
  delicious tasty yummy scrumptious mouthwatering divine heavenly magical
  highlight highlights standout stand_out standouts banger dope ace aced nailed
  wow woah whoa salute props golden spotless sparkling immaculate
  click_for_me clicked_for_me listens_to_us listen_to_us listens_to_everyone
  acts_on_feedback act_on_feedback acted_on_feedback takes_feedback_seriously
  work_life_balance flexible_hours
  paradise dreamy gem_of
`);
addWords(2.0, `
  listens listened listening cares respects valued valuing values empathetic
  empathy inclusive diverse flexible flexibility autonomy opportunities
  recognized recognised recognition mentorship mentoring mentored
  spacious roomy comfy well_lit airy tidy neat orderly
  trusted trust trusting
  fresh_and_clean
  helpful_staff friendly_staff polite_staff
  quick_and_easy fast_and_easy
  on_time ontime on_schedule
  uplifted energized energised energetic energizing
  accomplished accomplishment achieved achievement achievements
  proud pride grateful gratitude
  teamwork team_spirit
  high_quality
`);
addWords(-3.2, `
  nonsense ridiculous absurd preposterous farce
  fell_asleep fall_asleep falling_asleep snoozefest snooze_fest
  want_a_refund want_my_money_back money_back refund_please
  hostile_environment toxic_environment toxic_culture toxic_workplace
  worst_part worst_thing
  never_listens never_listen doesnt_listen does_not_listen
`);
addWords(-2.4, `
  bored boredom boring_as boring_af zoned_out zoned_out_completely
  yawn yawning yawned sleepy dozed dozing snooze
  unrealistic unreasonable unattainable impossible unsustainable impractical
  inefficient ineffective unproductive counterproductive
  clumsy shabby flimsy tacky sloppy slapdash
  bland tasteless undercooked overcooked spoiled spoilt stale_food cold_food
  understaffed overbooked overcrowded overcrowding
  low_morale morale_is_low morale_low poor_morale
  outage outages offline downtime
  wifi_kept_dropping internet_kept_dropping kept_dropping kept_crashing
  kept_freezing kept_lagging keeps_crashing keeps_freezing keeps_dropping
  projector_broken mic_not_working mic_issues audio_issues audio_problems
  sound_issues sound_problems video_issues
  nobody_cared nobody_listened no_one_cared no_one_listened
  felt_lost feel_lost felt_left_out
  nobody_told no_one_told
  lost_my_way
  bad_experience poor_experience terrible_experience horrible_experience
  poor_quality low_quality bad_quality
  disrespected_me treated_badly treated_unfairly treated_poorly
  underperform underperformed underperforming
  incompetence incompetent_staff rude_staff unhelpful_staff
  long_queue long_queues long_wait long_waits long_waiting
  no_response no_reply never_replied never_responded
  no_one_replied nobody_replied no_follow_up
`);
addWords(-1.6, `
  lost confusing_instructions silly childish
  refund cancel
  low
  dropped dropping
  too_many_meetings too_many_rules too_many_changes too_many_people
  boring_slides
`);

addWords(2.2, `
  felt_heard feel_heard being_heard felt_valued felt_respected felt_welcome
  felt_supported felt_appreciated felt_included feel_valued feel_respected
  feel_welcome feel_supported feel_appreciated feel_included
`);
addWords(-1.6, `
  overran overrun overruns overlong ran_over ran_long running_late
  went_off_topic off_topic off_track
  brushed_aside brushed_off
  favoritism favouritism nepotism cronyism
  cutting_out cut_out kept_cutting_out
  tedious
`);

// ---- Emoji / emoticon / rating pseudo-tokens ------------------------------
LEX["emo_vpos"] = 3.0;
LEX["emo_pos"] = 1.9;
LEX["emo_meh"] = -0.9;
LEX["emo_neg"] = -1.9;
LEX["emo_vneg"] = -3.0;

// ---- Words that need special handling (context dependent) -----------------
delete LEX["like"]; // handled in code ("I like it" vs. "like a boss")
delete LEX["k"];
for (const w of ["honestly", "frankly", "actually", "basically", "literally", "personally", "generally", "mostly", "simply", "obviously", "apparently", "evidently", "essentially", "overall", "anyway", "anyways"]) LEX[w] = 0;
LEX["okay"] = 0.4;
LEX["ok"] = 0.4;
LEX["alright"] = 0.4;
LEX["fine"] = 0.4;
LEX["fair"] = 0.3;
LEX["well"] = 0.4;
LEX["average"] = -0.3;
LEX["worth"] = 1.2;
LEX["fix"] = -0.8;
LEX["fixes"] = -0.8;
LEX["fixing"] = -0.8;
LEX["win"] = 1.5;
LEX["help"] = 1.0;
LEX["helps"] = 1.2;
LEX["helped"] = 1.6;
LEX["helping"] = 1.2;
LEX["assist"] = 1.0;
LEX["support"] = 1.2;
LEX["supported"] = 1.4;
LEX["agree"] = 0.8;
LEX["agreed"] = 0.5;
LEX["yes"] = 0.6;
LEX["thank"] = 1.5;
LEX["thanks"] = 1.5;
LEX["thankyou"] = 1.6;
LEX["learning"] = 0;
LEX["learned"] = 0.8;
LEX["learnt"] = 0.8;
LEX["insight"] = 1.2;
LEX["insights"] = 1.2;
LEX["takeaway"] = 0.9;
LEX["takeaways"] = 0.9;
LEX["suggest"] = -0.2;
LEX["suggestion"] = -0.2;
LEX["suggestions"] = -0.2;
LEX["suggested"] = -0.2;
LEX["concern"] = -0.8;
LEX["concerns"] = -0.8;
LEX["concerned"] = -0.8;
LEX["limit"] = -0.6;
LEX["limited"] = -1.2;
LEX["gap"] = -0.7;
LEX["gaps"] = -0.9;
LEX["pressure"] = -0.9;
LEX["skip"] = -0.6;
LEX["skipped"] = -0.9;
LEX["miss"] = -0.5;
LEX["missed"] = -1.0;
LEX["missing"] = -1.2;
LEX["absent"] = -0.8;
LEX["absence"] = -0.8;
LEX["noise"] = -0.6;
LEX["cold"] = -0.4;
LEX["complex"] = -0.4;
LEX["tough"] = -0.9;
LEX["hard"] = -0.7;
LEX["challenging"] = -0.4;
LEX["challenge"] = -0.2;
LEX["challenges"] = -0.3;
LEX["difficult"] = -1.2;
LEX["wrong"] = -1.8;
LEX["error"] = -1.4;
LEX["errors"] = -1.5;
LEX["mistake"] = -1.4;
LEX["mistakes"] = -1.5;
LEX["fault"] = -1.2;
LEX["faults"] = -1.2;
LEX["blame"] = -1.2;
LEX["ignore"] = -1.4;
LEX["ignores"] = -1.6;
LEX["ignored"] = -1.8;
LEX["decline"] = -1.0;
LEX["delay"] = -1.2;
LEX["delays"] = -1.4;
LEX["delayed"] = -1.4;
LEX["late"] = -1.0;
LEX["later"] = 0;
LEX["cancelled"] = -1.2;
LEX["canceled"] = -1.2;
LEX["basic"] = -0.3;
LEX["generic"] = -0.9;
LEX["plain"] = -0.4;
LEX["dated"] = -1.0;
LEX["worse"] = -2.2;
LEX["better"] = 1.8;
LEX["better_sug"] = -1.6;
LEX["best"] = 3.0;
LEX["worst"] = -3.4;
LEX["simple"] = 0.8;
LEX["easy"] = 1.4;
LEX["easier"] = 1.5;
LEX["clear"] = 1.6;
LEX["clearer"] = 1.5;
LEX["clean"] = 1.2;
LEX["quick"] = 0.8;
LEX["quickly"] = 0.6;
LEX["fast"] = 0.3;
LEX["slow"] = -1.8;
LEX["long"] = -0.3;
LEX["short"] = 0;
LEX["strong"] = 1.6;
LEX["solid"] = 1.6;
LEX["sharp"] = 1.3;
LEX["fresh"] = 1.2;
LEX["fun"] = 1.9;
LEX["funny"] = 1.7;
LEX["interactive"] = 1.9;
LEX["engaging"] = 2.5;
LEX["engaged"] = 1.4;
LEX["organized"] = 1.9;
LEX["organised"] = 1.9;
LEX["professional"] = 1.8;
LEX["practical"] = 1.7;
LEX["relevant"] = 1.5;
LEX["detailed"] = 1.3;
LEX["thorough"] = 1.5;
LEX["comprehensive"] = 1.5;
LEX["depth"] = 0.9;
LEX["structured"] = 1.2;
LEX["structure"] = 0.2;
LEX["flow"] = 0.2;
LEX["improvement"] = -0.8;
LEX["improved"] = 1.5;
LEX["improving"] = 0.8;
LEX["improvements"] = -0.5;
LEX["learned"] = 0.8;
LEX["problem"] = -1.4;
LEX["issue"] = -1.1;
LEX["issues"] = -1.2;
LEX["bug"] = -1.3;
LEX["bugs"] = -1.4;

/* ========================================================================== *
 *  2. MODIFIERS: negators, boosters, contrast, etc.
 * ========================================================================== */

const NEGATORS = new Set([
  "not", "no", "never", "none", "neither", "nor", "nobody", "nowhere",
  "without", "hardly", "barely", "scarcely", "rarely", "seldom", "nothing",
  "cannot", "zero", "lack", "lacks", "lacking", "lacked", "absence", "devoid",
  "isnt", "wasnt", "arent", "werent", "dont", "doesnt", "didnt", "cant",
  "couldnt", "wouldnt", "shouldnt", "wont", "havent", "hasnt", "hadnt",

]);

// Hindi-style post-fix negators: "accha nahi tha"
const POSTFIX_NEGATORS = new Set(["nahi", "nahin", "nhi", "nai", "nahiin"]);

const BOOSTERS = {
  extremely: 0.55, incredibly: 0.55, absolutely: 0.5, totally: 0.45,
  utterly: 0.5, completely: 0.45, entirely: 0.4, thoroughly: 0.4,
  insanely: 0.55, ridiculously: 0.5, remarkably: 0.45, exceptionally: 0.5,
  tremendously: 0.5, immensely: 0.5, hugely: 0.45, massively: 0.45,
  super: 0.4, ultra: 0.4, really: 0.35, very: 0.35, truly: 0.4, highly: 0.4,
  so: 0.25, such: 0.2, too: 0.25, damn: 0.3, damned: 0.3, bloody: 0.3,
  freaking: 0.3, frickin: 0.3, seriously: 0.3, genuinely: 0.35, deeply: 0.35,
  especially: 0.3, particularly: 0.3, awfully: 0.3, terribly: 0.3, crazy: 0.3,
  quite: 0.15, pretty: 0.15, rather: 0.15, much: 0.25, way: 0.3, far: 0.2,
  real: 0.2, major: 0.25, utter: 0.45, sheer: 0.35, total: 0.4, complete: 0.4,
  most: 0.2, more: 0.1, bahut: 0.45, bohot: 0.45, bohut: 0.45, bahot: 0.45,
  ekdum: 0.45, kaafi: 0.25, kafi: 0.25, bilkul: 0.3, bilkool: 0.3,
  // dampeners
  slightly: -0.45, somewhat: -0.4, kinda: -0.4, kindof: -0.4, sorta: -0.4,
  sortof: -0.4, fairly: -0.2, relatively: -0.3, mildly: -0.45,
  marginally: -0.45, moderately: -0.3, bit: -0.3, little: -0.3, barely: -0.4,
  partially: -0.35, partly: -0.35, almost: -0.2, nearly: -0.15,
  occasionally: -0.3, sometimes: -0.3, minor: -0.35, tiny: -0.4,
};
// multi-word dampeners are expressed as phrases that contribute no valence
// but are skipped as ordinary words; "a bit", "a little", "kind of", "sort of"
// are covered through their single-token parts ("bit", "little", "kind"/"sort").
BOOSTERS["kind"] = -0.1;
BOOSTERS["sort"] = -0.1;

const CONTRAST = new Set([
  "but", "however", "yet", "nevertheless", "nonetheless", "except",
  "lekin", "magar", "par", "parantu", "kintu",
]);
const CONCESSIVE_START = new Set(["although", "though", "despite", "whereas", "while", "inspite"]);

// zero-valence phrases that must be consumed as a unit (they contain tokens
// that would otherwise act as negators/contrast markers)
const NEUTRAL_PHRASES = [
  "never been so", "never been this", "never been more", "never felt so", "never felt this",
  "never felt more", "never seen such", "never seen anything so", "never had such",
  "never had a more", "never met such", "never seen a more", "never been happier",
  "never been prouder",
  "not only", "but also", "nothing but", "anything but", "all but", "no matter",
  "not just", "if not", "whether or not", "or not", "no one", "no doubt about",
  "at all", "not to mention", "no wonder",
];
for (const p of NEUTRAL_PHRASES) {
  const tokens = tokenizeRaw(p);
  const list = PHRASES.get(tokens[0]) || [];
  list.push({ tokens, score: 0, neutral: true });
  PHRASES.set(tokens[0], list);
}
// "no doubt" is positive, "no doubt about" neutral: keep the longer one first
for (const list of PHRASES.values()) list.sort((a, b) => b.tokens.length - a.tokens.length);

const QUANTIFIERS = new Set(["a", "single", "one", "any", "even", "once", "ever", "anything"]);
const BOUNDARY = new Set([",", ";", ":", "(", ")", "—", "–", "-", "…", "|", "/"]);

const LIKE_PREV = new Set([
  "i", "we", "you", "they", "really", "also", "all", "much", "truly", "just",
  "would", "will", "can", "could", "to", "she", "he", "who", "always",
  "definitely", "totally", "absolutely", "quite", "do", "did", "does", "still",
  "ill", "id", "ive", "wed", "theyd", "genuinely", "personally", "initially",
  "particularly", "especially", "honestly", "actually", "very",
]);

const GENERIC_LESS_OK = new Set([
  "unless", "regardless", "nevertheless", "nonetheless", "countless", "doubtless",
  "stainless", "bless", "less", "wireless", "cordless", "paperless",
  "contactless", "cashless", "wireless", "unless", "lesssons",
  "blameless", "fearless", "effortless", "seamless", "flawless", "tireless",
  "selfless", "timeless", "priceless", "peerless", "matchless", "spotless",
  "breathless", "speechless", "limitless", "boundless", "ageless", "faultless",
  "painless", "harmless", "worriless", ]);
const GENERIC_LESS_POSITIVE = new Set([
  "fearless", "effortless", "seamless", "flawless", "tireless", "selfless",
  "timeless", "priceless", "peerless", "matchless", "spotless", "limitless",
  "boundless", "faultless", "painless", "harmless", "blameless", "ageless",
]);
const GENERIC_FUL_NEG = new Set([
  "harmful", "hurtful", "painful", "stressful", "wasteful", "hateful",
  "regretful", "disrespectful", "awful", "doubtful", "fearful", "sorrowful",
  "shameful", "spiteful", "deceitful", "mournful", "woeful", "baleful",
  "tearful", "boastful", "vengeful", "remorseful", "resentful", "sinful",
  "unhelpful", "unsuccessful", "ungrateful", "unfaithful", "distressful",
]);

/* ========================================================================== *
 *  3. TOKENIZER
 * ========================================================================== */

function expandContractions(s) {
  return s
    .replace(/\bcan['’]?t\b/g, "can not")
    .replace(/\bcannot\b/g, "can not")
    .replace(/\bwon['’]?t\b/g, "will not")
    .replace(/\bshan['’]?t\b/g, "shall not")
    .replace(/\bain['’]?t\b/g, "is not")
    .replace(/\b(do|does|did|is|are|was|were|have|has|had|could|would|should|must|need|might|dare)n['’]?t\b/g, "$1 not")
    .replace(/\b(\w+)n['’]t\b/g, "$1 not")
    .replace(/['’](s|m|ll|re|ve|d)\b/g, "")
    .replace(/\bn['’]t\b/g, " not");
}

function tokenizeRaw(s) {
  const lower = expandContractions(
    s.toLowerCase().replace(/[`´‘’]/g, "'")
  );
  const spaced = lower
    .replace(/(\w)-(?=\w)/g, "$1 ") // hyphenated words -> separate words
    .replace(/[.!?]+/g, " ")
    .replace(/(["“”«»])/g, " ");
  const re = /[a-z0-9_]+(?:'[a-z]+)?|[,;:()—–\-…|/]/g;
  return (spaced.match(re) || []).map((t) => t.replace(/'/g, ""));
}

/* ========================================================================== *
 *  4. LEXICON LOOKUP (with morphology)
 * ========================================================================== */

const SUFFIX_RULES = [
  ["ies", "y"], ["ied", "y"], ["ily", "y"], ["iest", "y"], ["ier", "y"],
  ["ing", ""], ["ing", "e"], ["ed", ""], ["ed", "e"], ["es", ""], ["s", ""],
  ["ly", ""], ["ly", "e"], ["bly", "ble"], ["ally", ""], ["iness", "y"],
  ["ness", ""], ["ment", ""], ["er", ""], ["er", "e"], ["est", ""],
  ["est", "e"], ["ers", ""], ["ions", ""], ["ion", ""],
];

function lookupWord(w) {
  if (w in LEX) return LEX[w];
  if (w.length < 3) return undefined;

  // Elongation: "goooood" "soooo" "baaad"
  const c2 = w.replace(/(.)\1{2,}/g, "$1$1");
  const c1 = w.replace(/(.)\1+/g, "$1");
  for (const c of [c2, c1]) {
    if (c !== w && c in LEX) return LEX[c];
  }

  // Inflection / derivation
  for (const [suf, rep] of SUFFIX_RULES) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      const stem = w.slice(0, w.length - suf.length) + rep;
      if (stem in LEX && stem.length >= 3) return LEX[stem];
      // doubled consonant: "stopped" -> "stop"
      const stem2 = w.slice(0, w.length - suf.length);
      if (/(.)\1$/.test(stem2)) {
        const un = stem2.slice(0, -1) + rep;
        if (un in LEX && un.length >= 3) return LEX[un];
      }
    }
  }

  // un- / in- / dis- / non- negation prefixes
  for (const pre of ["un", "non", "dis", "mis", "in", "im", "ir"]) {
    if (w.startsWith(pre) && w.length - pre.length >= 4) {
      const base = lookupWordNoPrefix(w.slice(pre.length));
      if (base !== undefined && Math.abs(base) >= 0.8) return base * -0.85;
    }
  }

  // Productive suffixes
  if (w.endsWith("less") && w.length > 6 && !GENERIC_LESS_OK.has(w)) return -1.3;
  if (GENERIC_LESS_POSITIVE.has(w)) return 2.2;
  if (w.endsWith("ful") && w.length >= 6) return GENERIC_FUL_NEG.has(w) ? -1.6 : 1.0;
  if (/^(over|under)(priced|rated|hyped|worked|paid|staffed|crowded|whelming)$/.test(w)) return -1.4;
  if (/(phobic|ist)$/.test(w) && /^(rac|sex|homo|trans|xeno|islamo)/.test(w)) return -3;
  return undefined;
}

function lookupWordNoPrefix(w) {
  if (w in LEX) return LEX[w];
  for (const [suf, rep] of SUFFIX_RULES) {
    if (w.length - suf.length >= 3 && w.endsWith(suf)) {
      const stem = w.slice(0, w.length - suf.length) + rep;
      if (stem in LEX) return LEX[stem];
    }
  }
  return undefined;
}

/* ========================================================================== *
 *  5. PRE-PROCESSING: emoji, emoticons, ratings
 * ========================================================================== */

const EMOJI_VPOS = /[😍🥰😘🤩😻💯🏆🥇🌟💖💕💗💝❤♥🔥🎉🥳🙌👏✨⭐★😇🤗😁😆😂🤣😹]/gu;
const EMOJI_POS = /[😀😃😄😊🙂☺😎👍👌✌🤝💪😌😋🙏☀🌈👌]/gu;
const EMOJI_VNEG = /[🤬😡😠💩🤮🤢😖😫👿💀☠😾🖕]/gu;
const EMOJI_NEG = /[👎😞😢😭😔😟😕🙁☹😩😤😣😒😓😰😨😱💔🙄😬]/gu;
const EMOJI_MEH = /[😐😑😶🥱😴🤷]/gu;
const EMOTICONS = [
  [/(^|\s)(:-?\)+|=\)+|:-?d+|xd+|;-?\)|<3|:\]|\^_\^|\^\^|:-?p)(?=\s|$|[.,!?])/gi, " emo_pos "],
  [/(^|\s)(:-?\(+|=\(+|:'\(|:-?\/|:-?\||>:-?\(|-_-|:\[|t_t|;_;)(?=\s|$|[.,!?])/gi, " emo_neg "],
];

function preprocess(text) {
  let s = text;

  // Star ratings: "5/5", "9/10", "4.5 out of 5", "3 stars", "⭐⭐⭐"
  const ratingToken = (ratio) =>
    ratio >= 0.85 ? " emo_vpos " :
    ratio >= 0.65 ? " emo_pos " :
    ratio > 0.4 ? " " :
    ratio > 0.2 ? " emo_neg " : " emo_vneg ";
  s = s.replace(/(\d+(?:\.\d+)?)\s*(?:\/|out\s+of)\s*(5|10|100)\b/gi, (m, n, d) => {
    const ratio = parseFloat(n) / parseFloat(d);
    return ratio >= 0 && ratio <= 1 ? ratingToken(ratio) : m;
  });
  s = s.replace(/\b([0-5](?:\.\d)?)\s*[- ]?stars?\b/gi, (m, n) => ratingToken(parseFloat(n) / 5));
  s = s.replace(/(⭐|★){1,5}/gu, (m) => ratingToken(Math.min(m.length / 2, 5) / 5 || 0.2));

  // Emoticons first (they use punctuation), then emoji
  for (const [re, rep] of EMOTICONS) s = s.replace(re, rep);
  s = s
    .replace(EMOJI_VNEG, " emo_vneg ")
    .replace(EMOJI_VPOS, " emo_vpos ")
    .replace(EMOJI_NEG, " emo_neg ")
    .replace(EMOJI_POS, " emo_pos ")
    .replace(EMOJI_MEH, " emo_meh ")
    .replace(/[️‍]/g, "");

  // Common chat abbreviations
  s = s
    .replace(/\bgr8\b/gi, "great")
    .replace(/\bawsm\b/gi, "awesome")
    .replace(/\bfab\b/gi, "fabulous")
    .replace(/\bamzing\b/gi, "amazing")
    .replace(/\bgud\b/gi, "good")
    .replace(/\bgd\b/gi, "good")
    .replace(/\bnyc\b/gi, "nice")
    .replace(/\bthx\b|\bthnx\b|\bty\b|\btysm\b|\bthnks\b|\btq\b/gi, "thanks")
    .replace(/\bpls\b|\bplz\b|\bplss\b/gi, "please")
    .replace(/\bbcoz\b|\bbcz\b|\bcuz\b|\bcoz\b/gi, "because")
    .replace(/\bu\b/gi, "you")
    .replace(/\bur\b/gi, "your")
    .replace(/\br\b/gi, "are")
    .replace(/\bokk+\b/gi, "ok")
    .replace(/\bidk\b/gi, "i do not know")
    .replace(/\bimo\b|\bimho\b/gi, "in my opinion")
    .replace(/\bboaring\b|\bboreing\b|\bborring\b/gi, "boring")
    .replace(/\bterible\b|\bterrable\b|\btrible\b/gi, "terrible")
    .replace(/\bamazin\b|\bamazng\b/gi, "amazing")
    .replace(/\bexcelent\b|\bexellent\b|\bexcelant\b|\bexcellant\b/gi, "excellent")
    .replace(/\bawsome\b|\bawesom\b|\bawsum\b/gi, "awesome")
    .replace(/\bwonderfull\b|\bwondeful\b/gi, "wonderful")
    .replace(/\bhelpfull\b|\bhelpfil\b/gi, "helpful")
    .replace(/\bconfusing\b|\bconfusin\b|\bconfussing\b|\bconfusung\b/gi, "confusing")
    .replace(/\bdissapoint(ed|ing|ment)?\b/gi, (m, x) => "disappoint" + (x || ""))
    .replace(/\bdisapoint(ed|ing|ment)?\b/gi, (m, x) => "disappoint" + (x || ""))
    .replace(/\bunproffesional\b|\bunprofesional\b/gi, "unprofessional")
    .replace(/\bprofesional\b|\bproffesional\b/gi, "professional")
    .replace(/\bknowlegable\b|\bknowledgable\b|\bknowledgeble\b/gi, "knowledgeable")
    .replace(/\bperfec\b|\bperfact\b/gi, "perfect");
  return s;
}

/* ========================================================================== *
 *  6. SENTENCE SCORING
 * ========================================================================== */

function splitSentences(text) {
  return text
    .split(/(?<=[.!?…]+)\s+|\n+|\s+\|\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

const SARCASM = [
  /\b(?:yeah|oh|sure|right|wow)\W+(?:because|thanks|great|nice|wonderful|good\s+job|just\s+what)\b/i,
  /\bgreat\s+use\s+of\s+(?:everyone'?s?|our|my|your)\s+time\b/i,
  /\bjust\s+what\s+(?:we|i)\s+(?:needed|wanted)\b/i,
  /\bwhat\s+a\s+(?:great|wonderful|brilliant|fantastic)\s+idea\b/i,
  /\breally\s+needed\s+to\s+(?:last|take|go|be)\b/i,
  /\bnice\s+job\s+(?:breaking|ruining|messing|wasting)\b/i,
  /\bthanks\s+(?:a\s+lot|so\s+much)?\s*for\s+(?:nothing|wasting|ruining)\b/i,
  /\bwhat\s+a\s+(?:great|wonderful|brilliant|fantastic)\s+(?:waste|joke|way\s+to\s+(?:waste|ruin))\b/i,
  /\b(?:so|real)\s+(?:helpful|useful|great|nice)\s*\.\.\.?\s*not\b/i,
  /\bnot\s*!+\s*$/i,
  /\bsure\s+because\b/i,
  /\bgreat\.\.\.\s*(?:just|another)\b/i,
  /\bwow\W+(?:just\s+)?(?:wow|great)\W+(?:another|more)\b/i,
  /\bbest\s+(?:waste|joke)\b/i,
  /\b(?:totally|absolutely)\s+(?:worth|loved)\s+it\.\.\.\s*not\b/i,
];

function scoreSentence(sentence) {
  const original = sentence;
  const tokens = tokenizeRaw(preprocess(sentence));
  const n = tokens.length;

  // "could be (much) better", "should have been a lot better" => a criticism,
  // not praise.
  {
    const joined = tokens.join(" ");
    if (/\b(?:could|can|should|would|must|might)\s+(?:have\s+)?(?:be|been|get|do)\s+(?:(?:much|a|lot|lots|bit|way|far|even|little|slightly|still|so|quite|more)\s+)*better\b/.test(joined)) {
      for (let i = 0; i < n; i++) {
        if (tokens[i] === "better" && i >= 2 &&
            /^(?:could|can|should|would|must|might|have|be|been|get|do|much|a|lot|lots|bit|way|far|even|little|slightly|still|so|quite|more)$/.test(tokens[i - 1]) &&
            tokens.slice(Math.max(0, i - 6), i).some((t) => /^(?:could|can|should|would|must|might)$/.test(t))) {
          tokens[i] = "better_sug";
        }
      }
    }
  }

 // "Not bad, not great" / "neither good nor bad" -> deliberately lukewarm
  if (/\bnot\s+(?:too\s+|that\s+|so\s+|very\s+)?(?:bad|good|great|terrible|awful)\s*(?:,\s*|and\s+|but\s+)?not\s+(?:too\s+|that\s+|so\s+|very\s+)?(?:bad|good|great|terrible|awful)\b/.test(tokens.join(" ")) ||
      /\bneither\s+(?:good|bad|great|terrible)\s+nor\s+(?:good|bad|great|terrible)\b/.test(tokens.join(" "))) {
    return { pos: 0, neg: 0, found: [], startsWithContrast: false };
  }

  // "Some liked it, some didn't" -> deliberately mixed / reported opinions
  if (/\bsome\b[^,;]*[,;]\s*(?:while\s+|but\s+)?(?:some|others|a\s+few|the\s+rest)\b/.test(tokens.join(" "))) {
    return { pos: 0, neg: 0, found: [], startsWithContrast: false };
  }

  // ALL-CAPS emphasis words (only when the sentence is not entirely shouting)
  const capsWords = new Set();
  const words = original.match(/[A-Za-z]{2,}/g) || [];
  const hasLowerWord = words.some((w) => w !== w.toUpperCase());
  if (hasLowerWord) {
    for (const w of words) if (w.length >= 3 && w === w.toUpperCase()) capsWords.add(w.toLowerCase());
  } else if (words.length >= 1 && words.join("").length >= 4) {
    // Entire sentence in caps -> mild general amplification
    words.forEach((w) => w.length >= 3 && capsWords.add(w.toLowerCase()));
  }

  // --- Pass 1: group tokens into items, matching multi-word phrases ----------
  const items = [];
  for (let i = 0; i < n; ) {
    const t = tokens[i];
    if (BOUNDARY.has(t)) {
      items.push({ boundary: true, tok: t });
      i++;
      continue;
    }
    const cands = PHRASES.get(t);
    let matched = null;
    if (cands) {
      for (const c of cands) {
        if (i + c.tokens.length > n) continue;
        let ok = true;
        for (let k = 0; k < c.tokens.length; k++) {
          if (tokens[i + k] !== c.tokens[k]) { ok = false; break; }
        }
        if (ok) { matched = c; break; }
      }
    }
    if (matched) {
      items.push({
        tok: matched.tokens.join(" "),
        val: matched.neutral ? 0 : matched.score,
        phrase: true,
        neutral: !!matched.neutral,
        caps: false,
      });
      i += matched.tokens.length;
      continue;
    }
    items.push({ tok: t, caps: capsWords.has(t) });
    i++;
  }

  // --- Pass 2: base valence for single tokens -------------------------------
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (it.boundary || it.phrase) continue;
    const t = it.tok;
    if (t === "like") {
      const prev = items[k - 1];
      if (prev && !prev.boundary && LIKE_PREV.has(prev.tok)) it.val = 1.7;
      continue;
    }
    if (t === "kind" || t === "sort") continue; // dampener part of "kind of"
    const v = lookupWord(t);
    if (v !== undefined && v !== 0) it.val = v;
  }

  // --- Pass 3: contrast / concession weights --------------------------------
  const contrastIdx = [];
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (it.boundary || it.neutral) continue;
    if (CONTRAST.has(it.tok)) {
      // "though" in the middle behaves like "but"
      contrastIdx.push(k);
    } else if (it.tok === "though" && k > 0 && k < items.length - 2 &&
               items[k + 1] && !items[k + 1].boundary) {
      contrastIdx.push(k);
    }
  }
  const weight = new Array(items.length).fill(1);
  if (contrastIdx.length) {
    for (let k = 0; k < items.length; k++) {
      let seg = 0;
      for (const ci of contrastIdx) if (k > ci) seg++;
      weight[k] = seg === contrastIdx.length ? 1.5 : 0.5;
    }
  }
  // Concessive opening: "Although X, Y" -> X weaker, Y stronger.
  // Mid-sentence "X although Y": Y weaker.
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (it.boundary || !CONCESSIVE_START.has(it.tok)) continue;
    if (it.tok === "while" && k !== 0) continue;
    let e = k + 1;
    while (e < items.length && !items[e].boundary) e++;
    for (let j = k; j < e; j++) weight[j] *= 0.5;
    if (k === 0) for (let j = e; j < items.length; j++) weight[j] *= 1.2;
  }

  // --- Pass 4: apply context to each valenced item --------------------------
  const found = []; // { word, value }
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (it.val === undefined || it.val === 0) continue;
    let v = it.val;

    // Boosters / dampeners in the 3 previous items of the same clause
    let amount = 0;
    for (let d = 1; d <= 3; d++) {
      const p = items[k - d];
      if (!p || p.boundary) break;
      if (p.phrase) continue;
      const b = BOOSTERS[p.tok];
      if (b !== undefined) amount += b * (1 - 0.1 * (d - 1));
    }
    // "a bit"/"a little"/"kind of" style dampening is covered by BOOSTERS
    amount = Math.max(-0.65, Math.min(1.3, amount));
    v *= 1 + amount;

    // ALL-CAPS emphasis
    if (it.caps) v += v > 0 ? 0.7 : -0.7;

    // Negation (previous 3 items in the same clause)
    let negations = 0;
    for (let d = 1; d <= 6; d++) {
      const p = items[k - d];
      if (!p || p.boundary) break;
      if (p.phrase) {
        if (p.neutral) continue;
        break; // phrase already encodes its own polarity
      }
      if (NEGATORS.has(p.tok)) {
        // Normal scope is 3 words; "not a single ...", "no ... whatsoever" style
        // quantified negation reaches further.
        const after = items[k - d + 1];
        if (d <= 3 || (after && QUANTIFIERS.has(after.tok))) negations++;
      }
    }
    // Postfix negation (Hinglish): "accha nahi tha"
    for (let d = 1; d <= 3; d++) {
      const nx = items[k + d];
      if (!nx || nx.boundary) break;
      if (POSTFIX_NEGATORS.has(nx.tok)) { negations++; break; }
    }
    if (negations % 2 === 1) {
      // A negated positive is a mild negative ("not amazing"), a negated
      // negative is a mild positive ("not terrible").
      v = v > 0 ? -Math.min(2.0, 0.55 * v) : Math.min(1.8, 0.6 * Math.abs(v));
    }
    // A negated "very strong" word is still only mild: "not terrible" ~ +1
    v *= weight[k];
    found.push({ word: it.tok, value: v });
  }

  // --- Pass 5: sarcasm override ---------------------------------------------
  let sarcastic = false;
  for (const re of SARCASM) {
    if (re.test(original)) { sarcastic = true; break; }
  }

  // --- Aggregate -------------------------------------------------------------
  let pos = 0;
  let neg = 0;
  for (const f of found) {
    if (f.value > 0) pos += f.value;
    else neg += f.value;
  }
  if (sarcastic) {
    neg += -(Math.max(pos, 1.5) + 1.0);
    pos = 0;
  }

  // Emphasis through exclamation marks (amplifies the dominant polarity)
  const bangs = Math.min((original.match(/!/g) || []).length, 4);
  if (bangs && pos + neg !== 0) {
    const bump = 0.25 * bangs;
    if (pos + neg > 0) pos += bump;
    else neg -= bump;
  }

  const startsWithContrast = items.length > 0 && !items[0].boundary &&
    ["but", "however", "yet", "nevertheless", "nonetheless", "lekin", "magar"].includes(items[0].tok);

  return { pos, neg, found, startsWithContrast };
}

/* ========================================================================== *
 *  7. DOCUMENT-LEVEL ANALYSIS
 * ========================================================================== */

/**
 * Full analysis of a feedback message.
 * Returns { label: "positive" | "neutral" | "negative", score, positive, negative }.
 */
export function analyzeSentiment(text) {
  const raw = String(text || "");
  const sentences = splitSentences(raw);
  const scored = sentences.map(scoreSentence);

  // A sentence that opens with "But..." / "However..." overrides the previous one.
  for (let i = 1; i < scored.length; i++) {
    if (scored[i].startsWithContrast) {
      scored[i - 1].pos *= 0.5;
      scored[i - 1].neg *= 0.5;
      scored[i].pos *= 1.3;
      scored[i].neg *= 1.3;
    }
  }

  let pos = 0;
  let neg = 0;
  for (const s of scored) {
    pos += s.pos;
    neg += s.neg;
  }
  const net = pos + neg;
  const spread = pos - neg;

  let label = "neutral";
  if (Math.abs(net) >= 0.5) {
    label = net > 0 ? "positive" : "negative";
    // Genuinely mixed feedback (strong praise AND strong criticism, nearly
    // balanced) is reported as neutral.
    if (pos >= 1.5 && neg <= -1.5 && Math.abs(net) < 0.22 * spread) label = "neutral";
  }

  return {
    label,
    score: Math.round((net / Math.sqrt(net * net + 15)) * 1000) / 1000,
    positive: Math.round(pos * 100) / 100,
    negative: Math.round(neg * 100) / 100,
  };
}

/**
 * Sentiment label used by the app / analytics chart.
 */
export function scoreSentiment(text) {
  return analyzeSentiment(text).label;
}

/* ========================================================================== *
 *  8. PROFANITY, SLURS, THREATS AND PERSONAL ATTACKS
 * ========================================================================== */

// Words that are matched in "stretchable, suffix-tolerant" form:
// letters may be repeated (fuuuck), and common suffixes are accepted
// (fucking, shitty, bitches, assholes, dickhead).
const STRONG_STEMS = [
  // English profanity
  "fuck", "fuk", "fck", "fcuk", "fuq", "fvck", "phuck", "phuk", "feck",
  "motherfuck", "mofo", "shit", "shyt", "sht", "shite", "shiit", "bullshit", "horseshit", "dipshit",
  "dumbshit", "apeshit", "batshit", "chickenshit", "shitshow", "shithole",
  "bitch", "biatch", "beyotch", "bytch", "btch", "bastard", "asshole",
  "arsehole", "asshat", "asswipe", "dumbass", "jackass", "smartass", "fatass",
  "cunt", "twat", "slut", "whore", "wanker", "tosser", "bellend",
  "prick", "dickhead", "dick", "bollocks", "bollock", "dildo", "jizz",
  "blowjob", "handjob", "rimjob", "porn", "porno", "cumshot", "bukkake",
  "nutsack", "ballsack", "douche", "douchebag", "scumbag",
  "dirtbag", "sleazebag", "shithead", "cockhead", "wank", "wanking",
  "jackoff", "jerkoff", "cocksucker", "cocksucking", "dickwad", "fuckwit",
  "twatwaffle", "cockwomble", "pissoff", "knobhead", "arse", "idiot", "moron", "imbecile", "cretin", "dumbfuck", "halfwit",
  "dimwit", "nitwit", "numbskull", "pervert", "stfu", "wtf", "gtfo", // Sexual violence and abuse
  "rape", "raped", "rapist", "raping", "molest", "molester", "molested", "pedo",
  "pedophile", "paedophile", "paedo", "incest",
  // Slurs
  "nigger", "nigga", "niggah", "nigguh", "niggas", "niggers", "faggot", "faggy", "fag",
  "fagot", "dyke", "tranny", "shemale", "retard", "retarded", "retards",
  "chink", "chinky", "gook", "kike", "wetback", "beaner",
  "towelhead", "raghead", "sandnigger", "paki", "darkie", "darky",
  "halfbreed", "mongoloid", "spaz", "spastic", "zipperhead",
  "honky", "redskin", "injun", "squaw", "wop",
  "dago", "slanteye", "jigaboo", "porchmonkey", // Hindi / Urdu / Hinglish
  "chutiya", "chutiye", "chutia", "chutiyapa", "chutiyaa", "choot", "chut",
  "lund", "lauda", "laude", "lavda", "lavde", "lawda", "lawde", "loda",
  "lodu", "lodey", "madarchod", "maderchod", "madarchodd", "madrchod",
  "mdrchod", "behenchod", "bhenchod", "benchod", "bhenchodd", "behnchod",
  "bhosdike", "bhosdika", "bhosadike", "bhosadi", "bhosdi", "bhosda",
  "bsdk", "bkl", "mkc", "gandu", "gaandu", "gaand", "harami",
  "haraami", "haramzada", "haramzade", "haramzadi", "haramkhor", "kamina",
  "kamine", "kaminey", "kutta", "kutte", "kutti", "kuttiya", "kuttey",
  "randi", "raand", "randwa", "bakchod", "bakchodi", "bakchodd", "tatti",
  "jhatu", "jhaatu", "jhant", "jhaant", "chodu", "chodu", "lavdu", "lawdu", "hijda", "suar", "suwar", "bhadwa", "bhadwe", "bhadva", "dalla", "gaandfat", "gandfat", "tharki", "chinal", "chhinal", "raandi",
  // Other languages
  "puta", "putas", "puto", "putos", "mierda", "cabron", "pendejo", "pendeja",
  "joder", "chingar", "chingada", "chingado", "verga", "hijodeputa",
  "merde", "putain", "connard", "connasse", "salope", "encule", "enculer",
  "scheisse", "scheiss", "arschloch", "wichser", "hurensohn", "fotze",
  "cazzo", "stronzo", "vaffanculo", "caralho", "filhodaputa", "puttana",
  "maricon", "gilipollas", "mamahuevo",
  "kurwa", "pizda", "blyat", "blyad", "cyka", "sukablyat",
];

// Whole-word only matches (short or ambiguous words; no suffix tolerance)
const EXACT_PROFANITY = new Set([
  "ass", "asses", "cock", "cocks", "pussy", "pussies", "piss", "pisser",
  "pissing", "cum", "cums", "cumming", "tits", "titty", "titties", "boner",
  "anal", "wank", "wanker", "wankers", "skank", "spic", "spics", "spick",
  "skanks", "dyke", "dykes", "coon", "coons", "bitching", "fuc", "fuk", "fck", "sh1t", "kys", "mofos",
  "azz", "a55", "b1tch", "d1ck", "pr1ck",
  "cunts", "twats", "whores", "sluts", "bastards",
  "tard", "tards", "slutty", "whorish", ]);

// Phrases (regex on normalized lowercase text)
const PROFANE_PHRASES = [
  // Abuse / telling someone to go away or hurt themselves
  /\b(?:go|get)\s+(?:and\s+)?(?:to\s+hell|die|kill\s+(?:your|ur)\s*self|f+u+c+k\s+(?:your|ur)\s*self)\b/,
  /\b(?:rot|burn)\s+in\s+hell\b/,
  /\bdrop\s+dead\b/,
  /\bdie\s+in\s+a\s+(?:fire|ditch|hole)\b/,
  /\b(?:kill|hang|end|unalive|off)\s+(?:your|ur|you)\s*self\b/,
  /\b(?:i|we|ill)\s+(?:\w+\s+){0,3}?(?:kill|murder|stab|shoot|rape|strangle|behead|lynch)\s+(?:you|u)\b/,
  /\b(?:kill|murder|stab|shoot|rape|strangle|behead|lynch)\s+(?:him|her|them|all|everyone|everybody|every\s+one|the\s+(?:teacher|speaker|instructor|host|manager|boss|trainer|professor|prof|organizer|organiser|mentor|lead|team|staff))\b/,
  /\bbeat\s+(?:you|u|him|her|them)\s+up\b/,
  /\b(?:punch|slap)\s+(?:you|u|him|her|them|your\s+face|his\s+face|her\s+face)\b/,
  /\b(?:i|we)\s+(?:will|shall|am\s+going\s+to|gonna|wanna|want\s+to|would\s+like\s+to)\s+(?:kill|murder|stab|rape|strangle|behead)\b(?!\s+(?:it|this|that|the|time|boredom|my\s+interest))/,
  /\b(?:i|we)(?:\s+will|\s+am\s+going\s+to|\s+gonna)\s+(?:find|get|hunt)\s+(?:you|u|him|her|them)\b/,
  /\bhope\s+(?:you|u|he|she|they)\s+(?:all\s+)?(?:die|dies|rot|burn|suffer|get\s+(?:hurt|cancer|raped|killed)|choke)\b/,
  /\b(?:you|u|he|she|they)\s+(?:should|must|deserve\s+to|need\s+to|ought\s+to)\s+(?:die|burn|rot|suffer|be\s+(?:killed|shot|raped|hanged))\b/,
  /\bi\s+know\s+where\s+(?:you|u)\s+live\b/,
  /\b(?:bomb|shoot\s+up|blow\s+up)\s+(?:the|this|that)\s+(?:place|room|building|office|class|school|college|session)\b/,
  // Insults aimed at someone
  /\bshut\s+(?:the\s+)?(?:\w+\s+)?up\b/,
  /\bshutup\b/,
  /\b(?:jerk|jack|wank)(?:ing)?\s+off\b/,
  /\bscrew\s+(?:you|u|off|this\s+(?:guy|idiot|loser))\b/,
  /\b(?:f|eff)\s*off\b/,
  /\bfuck\w*\s+off\b/,
  /\bup\s+yours\b/,
  /\bkiss\s+my\s+(?:ass|arse|butt)\b/,
  /\bsuck\s+(?:my|a|his|her|their|your|ur)\s+(?:dick|cock|balls|ass|d)\b/,
  /\beat\s+(?:shit|dirt|crap)\b/,
  /\bpiece\s+of\s+(?:shit|crap|garbage|trash|filth|scum)\b/,
  /\bson\s+of\s+a\s+(?:bitch|whore|gun)\b/,
  /\bsonofa\w+\b/,
  /\bbite\s+me\b/,
  /\bgo\s+(?:fuck|screw)\s+(?:yourself|urself|off)\b/,
  /\bdamn\s+(?:you|u)\b/,
  /\b(?:you\s+(?:are|r)|u\s+(?:are|r)|youre)\s+(?:a\s+|an\s+|the\s+)?(?:so\s+|such\s+|really\s+|very\s+|total\s+|complete\s+|real\s+|absolute\s+)*(?:stupid|dumb|idiotic|brainless|moronic|retarded|ugly|fat|worthless|pathetic|clown|joker|loser|trash|garbage|scum|waste\s+of\s+(?:space|skin|oxygen)|dog|pig|donkey|animal|creep|liar|coward|psycho|maniac|lunatic)\b/,
  /\b(?:he|she|they|that\s+guy|this\s+guy|the\s+(?:teacher|speaker|instructor|host|manager|boss|trainer|professor|prof|organizer|organiser|mentor|lead))\s+(?:is|are|was|were)\s+(?:a\s+|an\s+|the\s+)?(?:so\s+|such\s+|really\s+|very\s+|total\s+|complete\s+|real\s+|absolute\s+)*(?:stupid|dumb|idiotic|brainless|moronic|retarded|ugly|fat|worthless|clown|joker|loser|scum|dog|pig|donkey|animal|creep|psycho|maniac|lunatic)\b/,
  /\b(?:what\s+an?|such\s+an?)\s+(?:clown|loser|joker|donkey|creep|psycho|maniac)\b/,
  /\b(?:total|complete|absolute|real)\s+(?:loser|clown|joker|donkey|psycho|maniac|scum)\b/,
  /\b(?:ugly|fat|stupid|dumb)\s+(?:face|pig|cow|dog|bitch|bastard|loser|idiot|fool|clown|joker|donkey|moron|woman|man|girl|boy|guy|person|teacher|speaker|instructor)\b/,
  /\bgo\s+back\s+to\s+(?:your|ur)\s+(?:country|village|home|shithole)\b/,
  /\b(?:dirty|filthy)\s+(?:jew|muslim|hindu|christian|arab|indian|chinese|immigrant|foreigner|refugee|gay|lesbian)s?\b/,
  /\b(?:kill|exterminate|gas|deport|eliminate)\s+(?:all\s+)?(?:the\s+)?(?:jews|muslims|hindus|christians|arabs|blacks|whites|gays|lesbians|immigrants|foreigners|refugees|dalits|women)\b/,
  // Hinglish phrases
  /\b(?:teri|tumhari|uski|iski)\s+(?:maa|behen|bhen|ammi|amma)\b/,
  /\b(?:maa|ma|behen|bhen|bahen|bahan)\s+(?:ki|ke|ka|ko)\s+(?:chut|choot|lund|lauda|gaand|gand|aankh|chod)\w*\b/,
  /\b(?:maa|ma|behen|bhen)\s*(?:chod|chud|ki\s*chut)\w*\b/,
  /\bmaachod\w*\b/,
  /\b(?:gaand|gand|gaandh)\s+(?:mar|maar|marwa|phat|faad|fad|me|mein|mai)\w*\b/,
  /\bchod\s+(?:dunga|doonga|dungi|diya|do)\s+(?:tujhe|tumhe|usse|isse)\b/,
  /\b(?:tujhe|tumhe|usse|isse)\s+(?:chod|maar|goli)\b/,
  /\bmar\s+ja(?:o)?\b/,
  /\bjaa?\s+mar\b/,
  /\bmaa\s+chod\w*\b/,
  /\bchup\s+(?:kar|rah|reh)\b/,
  /\b(?:m\s*c|b\s*c)\s+(?:m\s*c|b\s*c)\b/,
  /\btu\s+(?:chutiya|gandu|harami|kutta|kamina|bewakoof)\b/,
  /\bsale\s+(?:harami|kutte|kamine|chutiye|gandu)\b/,
];

const HOMOGLYPHS = {
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y",
  "і": "i", "ј": "j", "ѕ": "s", "һ": "h", "ԁ": "d", "ɡ": "g", "ո": "n",
  "ο": "o", "ν": "v", "α": "a", "ε": "e", "ι": "i", "κ": "k", "ρ": "p",
  "τ": "t", "υ": "u", "ß": "ss", "ø": "o", "đ": "d", "ł": "l", "æ": "ae",
  "œ": "oe", "ı": "i",
};

function normalizeUnicode(text) {
  let s = String(text || "").normalize("NFKD");
  s = s.replace(/[̀-ͯ]/g, ""); // strip accents
  s = s.replace(/[​-‏⁠﻿­]/g, ""); // zero-width / soft hyphen
  s = s.toLowerCase();
  s = s.replace(/[Ѐ-ӿͰ-Ͽßøđłæœıɡԁһո]/g, (c) => HOMOGLYPHS[c] || c);
  s = s.replace(/[’‘`´]/g, "'");
  return s;
}

const LEET = {
  "@": "a", "$": "s", "0": "o", "1": "i", "3": "e", "4": "a", "5": "s",
  "7": "t", "8": "b", "!": "i", "|": "i", "+": "t", "€": "e", "£": "l",
  "¥": "y", "(": "c", "<": "c", "9": "g",
};
const MASKS = new Set(["*", "#", "%", "_", "•", "×", "^", "?"]);

function leetify(token) {
  // Only treat digits/symbols as letters when the token also contains letters.
  if (!/[a-z]/.test(token)) return token;
  let out = "";
  for (const ch of token) out += LEET[ch] !== undefined ? LEET[ch] : ch;
  return out;
}

// Build regexes: every letter may repeat, common suffixes are tolerated.
const SUFFIX = "(?:s|es|ed|er|ers|ing|in|y|ie|ies|ier|iest|ty|head|heads|face|faces|hole|holes|wit|wits|boy|boys|up|ups|off|ass|a|ah|uh|o|z|zz|e|ee)?";
function stretch(word) {
  return word.split("").map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "+").join("");
}
const STRONG_STEM_LIST = STRONG_STEMS;
const STRONG_REGEXES = STRONG_STEM_LIST.map((w) => ({
  word: w,
  re: new RegExp("^" + stretch(w) + (w.length <= 4 ? "(?:s|es|ed|er|ers|ing|in|y|z|a|ah|o)?" : SUFFIX) + "$"),
}));
// Roots that are never a legitimate substring of any normal word.
const EMBEDDED_ROOTS = [/f+u+c+k+/, /m+o+t+h+e+r+f+u+/, /b+u+l+l+s+h+i+t+/, /h+o+r+s+e+s+h+i+t+/, /c+o+c+k+s+u+c+k/, /n+i+g+g+(?:e+r|a+|a+h|u+h)/, /f+a+g+g+o+t/, /m+a+d+a+r+c+h+o+d/, /b+e+h+e+n+c+h+o+d/, /b+h+e+n+c+h+o+d/, /c+h+u+t+i+y+a/, /b+h+o+s+d+i+k/];
// Benign words that contain a strong stem (checked before blocking an embedded hit)
const SAFE_WORDS = new Set([
  "scunthorpe", "cockburn", "dickinson", "dickens", "hancock", "peacock",
  "shiitake", "shitake", "shittim", "assess", "assessment", "assistant",
  "assist", "class", "classic", "grass", "mass", "pass", "bass", "brass",
  "glass", "passage", "massage", "message", "bassist", "compass", "embassy",
  "assume", "asset", "assign", "associate", "assure", "cassette", "analysis", "analyst", "analytics", "analyze", "analyse", "canal", "banal",
  "title", "titles", "titan", "titanic", "tithe", "constitution",
  "cocktail", "cockpit", "cockroach", "hitchcock", "shuttlecock", "woodcock",
  "penistone", "cumin", "cumbersome", "cumulative", "document", "circumstance",
  "accumulate", "cucumber", "succumb", "documentation",
  "arsenal", "arsenic", "particular", "parsley", "therapist", "grape", "drape", "scrape", "trapeze", "rapid",
  "rapidly", "rapport", "rapt", "drapery", "grapefruit", "crape",
  "therapy", "raptor", "parapet", "sparse", "grapevine", "scrap", "wrap",
  "strap", "trap", "tap", "gap", "cap", "map", "nap", "rap", "lap", "sap",
  "hoe", "shoe", "shoes", "horseshoe", "tomahawk", "mongolia", "mongolian",
  "niger", "nigeria", "nigerian", "snigger", "sniggered",
  "essex", "middlesex", "sussex", "wessex", "xx", "mishit",
  "pussycat", "pussyfoot", "pussy_willow", "bitcoin", "chutney", "chute", "chutes", "parachute",
  "chuck", "chucked", "lundy", "lunds", "lunge", "lunch", "lung",
  "gandhi", "gander", "gandalf", "gandy", "chutzpah", "tatting", "tattle",
  "pedometer", "pedal", "pedagogy", "pedestrian", "pediatric", "pediatrician",
  "peddle", "pedant", "pedigree", "pedro", "spicy", "spice", "spices", "spiced", "spicier", "spicer", "specific", "special",
  "wopr", "dagoba", "raccoon", "cocoon", "cooney", "idiom", "idiomatic", "idioms", "idiosyncrasy", "idiosyncratic",
  "moroni", "moroccan", "morocco", "prickly", "slutsky", "fagin", "fagan", "hellenic", "shellac", "shell", "shelly", "shelter", "shellfish",
  "scumble", "putative", "putter", "putt", "putty",
  "computer", "compute", "computing", "disputed", "deputy", "reputation",
  "putin", "putnam", "putney", "putrid", "putsch",
  "vergara", "vergil", "merder",
  "knobby", "dallas", "dalai", "dallas", "dalle", "dalles",
  "suarez", "salad", "salary", "sale", "sales", "salon",
  "salt", "salvage", "salve", "salute", "sally", "salem", "salma",
  "harambe", "harmony", "harm", "harmful", "harmless",
  "kaminsky", "kamil", "kamal", "kamala",
  "mfa", "mfg", "mfi", "mfp", "mfr",
  "tattie", "tattoo", "tattooed", "tattoos",
  "wankel", "tardy", "standard", "mustard", "hijra", "hijras",
  "nazir", "nazim", "nazar",
  "cumbria", "cumberland", "cummings", "cummins",
  "tittle", "tittles",
  "analogue", "analog", "analogy", "analogies", "analyses",
  "pissarro", "pistachio",
  "slage", "slagheap",
  "bonero",
  "negroni", "japan", "japanese", "japonica",
  "hoedown", "hoer",
  "assn", "assoc", "assos",
  "dykstra",
  "cockney", "cocker", "cockatoo", "cockatiel", "cockle", "cocktails",
  "pussycats",
  "pistol", "pistols",
  ]);

function isSafeWord(w) {
  return SAFE_WORDS.has(w);
}

function collapseRuns(w, max) {
  const re = new RegExp("(.)\\1{" + max + ",}", "g");
  return w.replace(re, "$1".repeat(max));
}

// Wildcard match for masked words: f**k, sh*t, b*tch, a$$hole (after leetify)
function maskedMatch(token) {
  if (!/[*#%^•×?_]/.test(token)) return false;
  if (token.length < 3 || token.length > 16) return false;
  const letters = token.replace(/[*#%^•×?_]/g, "");
  if (letters.length < 2) return false;
  const suffixes = ["", "s", "es", "ed", "er", "ers", "ing", "in", "y", "head", "face"];
  for (const stem of STRONG_STEM_LIST) {
    if (stem.length < 4) continue; // too ambiguous when masked
    for (const suf of suffixes) {
      const cand = stem + suf;
      if (cand.length !== token.length) continue;
      let ok = true;
      for (let i = 0; i < cand.length; i++) {
        const c = token[i];
        if (c !== cand[i] && !/[*#%^•×?_]/.test(c)) { ok = false; break; }
      }
      if (ok) return true;
    }
  }
  for (const w of EXACT_PROFANITY) {
    if (w.length < 4) continue;
    if (w.length !== token.length) continue;
    let ok = true;
    for (let i = 0; i < w.length; i++) {
      const c = token[i];
      if (c !== w[i] && !/[*#%^•×?_]/.test(c)) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

function wordIsProfane(word) {
  if (!word || word.length < 2) return false;
  if (isSafeWord(word)) return false;

  const reduced3 = collapseRuns(word, 2); // fuuuck -> fuuck (regex stretch handles the rest)
  if (EXACT_PROFANITY.has(word) || EXACT_PROFANITY.has(reduced3)) return true;

  for (const { re } of STRONG_REGEXES) {
    if (re.test(word)) return true;
  }
  if (word.length >= 4) {
    for (const re of EMBEDDED_ROOTS) {
      if (re.test(word)) return true;
    }
  }
  return false;
}

function tokenProfane(rawToken) {
  // strip surrounding punctuation but keep mask characters and leet symbols
  let t = rawToken.replace(/^[.,;:?!"'()\[\]{}<>~`\\/=&-]+|[.,;:?!"'()\[\]{}<>~`\\/=&-]+$/g, "");
  if (!t) return false;
  // Contractions ("who're", "we're") are never joined into one word.
  if (t.includes("'")) return t.split("'").some((part) => part.length >= 3 && tokenProfane(part));
  if (maskedMatch(t)) return true;

  const variants = new Set();
  variants.add(t);
  variants.add(leetify(t));
  // strip any remaining non-letters inside tokens ("f.u.c.k", "sh-it", "f_u_c_k")
  const lettersOnly = leetify(t).replace(/[^a-z]/g, "");
  if (lettersOnly.length >= 3 && lettersOnly !== t) variants.add(lettersOnly);
  // also split compound tokens on common separators
  for (const part of t.split(/[._\-/\\+]+/)) {
    if (part.length >= 2) {
      variants.add(part);
      variants.add(leetify(part));
    }
  }
  for (const v of variants) {
    const w = v.replace(/[^a-z]/g, (ch) => (MASKS.has(ch) ? ch : ""));
    if (!w) continue;
    if (maskedMatch(w)) return true;
    if (wordIsProfane(w.replace(/[*#%^•×?_]/g, ""))) return true;
  }
  return false;
}

// Letters separated by spaces or dots: "f u c k", "s.h.i.t", "f-u-c-k"
function spelledOutProfane(text) {
  const re = /(?:^|[\s.,;:!?])((?:[a-z0-9@$][\s.\-_*]+){2,}[a-z0-9@$])(?=$|[\s.,;:!?])/g;
  let m;
  while ((m = re.exec(text))) {
    const joined = leetify(m[1].replace(/[\s.\-_*]+/g, ""));
    if (joined.length >= 3 && wordIsProfane(joined)) return true;
  }
  return false;
}

// Adjacent short fragments: "fu ck", "sh it", "bit ch"
function splitWordProfane(text) {
  const toks = text.split(/\s+/).map((t) => leetify(t.replace(/[^a-z0-9@$!|+]/g, ""))).filter(Boolean);
  for (let i = 0; i + 1 < toks.length; i++) {
    const a = toks[i];
    const b = toks[i + 1];
    if (a.length > 4 || b.length > 4) continue;
    if (a.length < 2 || b.length < 2) continue;
    const joined = a + b;
    if (joined.length < 4) continue;
    // Only unmistakable roots; never join normal words ("as sess" etc.)
    if (/^(?:f+u+c+k+|s+h+i+t+|b+i+t+c+h+|c+u+n+t+|w+h+o+r+e+|d+i+c+k+|a+s+s+h+o+l+e+)/.test(joined) &&
        !SAFE_WORDS.has(joined)) {
      // make sure the two fragments aren't each a normal word of their own
      if (!(isCommonWord(a) && isCommonWord(b))) return true;
    }
  }
  return false;
}

const COMMON_FRAGMENTS = new Set([
  "the", "and", "for", "you", "with", "that", "this", "was", "are", "his", "her",
  "its", "our", "out", "but", "not", "all", "can", "had", "has", "have", "who",
  "one", "bit", "sit", "hit", "fit", "lit", "kit", "pit", "wit", "hi",
  "it", "is", "in", "on", "at", "as", "an", "or", "so", "to", "we", "me", "my", "re", "ve", "ll",
  "up", "us", "be", "by", "do", "go", "he", "if", "no", "of", "am", "ok",
]);
function isCommonWord(w) {
  return COMMON_FRAGMENTS.has(w);
}

/**
 * Returns true if the text looks like real, human-typed feedback rather
 * than spam / keyboard mashing / a wall of repeated characters.
 */
export function isMeaningfulText(text) {
  const cleaned = text.trim();
  if (cleaned.length < 3) return false;

  // Reject text that's overwhelmingly a single repeated character, e.g. "aaaaaaaaaa"
  const collapsed = cleaned.replace(/(.)\1{3,}/gi, "$1");
  if (collapsed.length < cleaned.length * 0.5) return false;

  const letters = cleaned.replace(/[^a-zA-Z]/g, "");
  if (letters.length < Math.min(3, cleaned.length)) {
    // Almost no actual letters (e.g. "12345", "!!!???")
    return false;
  }

  // Needs at least one real "word" of 2+ letters
  const words = cleaned.toLowerCase().match(/[a-z']+/g) || [];
  const realWords = words.filter((w) => w.length >= 2);
  if (realWords.length < 1) return false;

  // --- Smarter gibberish / spam detection ---------------------------------
  // Keyboard-mashing ("asdfghjkl", "qwertyuiop", "zxcvbnm", "hjkl")
  const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "poiuytrewq", "lkjhgfdsa", "mnbvcxz", "1234567890"];
  const looksKeyboardMash = (w) => {
    if (w.length < 5) return false;
    return KEYBOARD_ROWS.some((row) => {
      for (let i = 0; i + 5 <= row.length; i++) {
        if (w.includes(row.slice(i, i + 5))) return true;
      }
      return false;
    });
  };
  // A "word" with no vowels at all and 5+ letters, or implausible consonant runs
  const looksGibberish = (w) => {
    if (w.length < 5) return false;
    if (looksKeyboardMash(w)) return true;
    if (!/[aeiouy]/.test(w)) return true;
    if (/[^aeiouy\s']{6,}/.test(w)) return true;
    // Alternating-gibberish: very low vowel ratio on long words
    const vowels = (w.match(/[aeiouy]/g) || []).length;
    return w.length >= 9 && vowels / w.length < 0.15;
  };

  const longWords = realWords.filter((w) => w.length >= 4);
  if (longWords.length >= 1) {
    const gib = longWords.filter(looksGibberish).length;
    // If most meaningful-length words are gibberish, it's not real feedback
    if (gib / longWords.length >= 0.7 && realWords.length <= 6) return false;
    if (gib >= 3 && gib / longWords.length >= 0.6) return false;
  }

  // The same word/phrase repeated over and over ("test test test test")
  if (realWords.length >= 4) {
    const freq = new Map();
    for (const w of realWords) freq.set(w, (freq.get(w) || 0) + 1);
    const top = Math.max(...freq.values());
    if (top / realWords.length >= 0.75 && freq.size <= 2) return false;
  }

  // Wall of links with almost no text
  const urlCount = (cleaned.match(/https?:\/\/|www\./gi) || []).length;
  if (urlCount >= 2 && realWords.length - urlCount * 2 < 4) return false;

  return true;
}

function expandForPhrases(s) {
  return s
    .replace(/\bcan['’]?t\b/g, "can not")
    .replace(/\bwon['’]?t\b/g, "will not")
    .replace(/\b(\w+)n['’]t\b/g, "$1 not")
    .replace(/['’]re\b/g, " are")
    .replace(/['’]m\b/g, " am")
    .replace(/['’]ll\b/g, " will")
    .replace(/['’]ve\b/g, " have")
    .replace(/['’]d\b/g, " would")
    .replace(/['’]s\b/g, " is");
}

// Real people / characters whose names collide with a blocked word.
const NAME_ALLOWLIST = /\bdick\s+(?:cheney|van\s+dyke|clark|tracy|grayson|york|whittington|dastardly|francis|fosbury|wolf|powell|smith|butkus|tiger|durbin|advocaat|rowe|king)\b/g;

export function containsProfanity(text) {
  const norm = normalizeUnicode(text).replace(NAME_ALLOWLIST, " ");
  if (!norm.trim()) return false;

  // 1. Phrase-level abuse, threats, directed insults (also on a leet-normalised copy)
  const asciiPhraseText = norm.replace(/[^a-z0-9\s']/g, " ").replace(/\s+/g, " ");
  const expanded = expandForPhrases(asciiPhraseText);
  const leetPhraseText = leetify(norm).replace(/[^a-z\s']/g, " ").replace(/\s+/g, " ");
  const phraseTargets = [asciiPhraseText, expanded, leetPhraseText, collapseRuns(leetPhraseText, 2)];
  for (const re of PROFANE_PHRASES) {
    for (const target of phraseTargets) {
      if (re.test(target)) return true;
    }
  }

  // 2. Token-level (handles leet speak, masks, elongation, suffixes)
  const rawTokens = norm.split(/\s+/).filter(Boolean);
  for (const tok of rawTokens) {
    if (tokenProfane(tok)) return true;
  }

  // 3. Spaced-out letters and split roots
  if (spelledOutProfane(norm)) return true;
  if (splitWordProfane(norm)) return true;

  return false;
}

export function sanitizePlainText(text) {
  // Strip any HTML tags defensively; the client also never renders raw HTML.
  return text.replace(/<[^>]*>/g, "").trim();
}
