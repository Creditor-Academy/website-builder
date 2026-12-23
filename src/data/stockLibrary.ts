import type { PexelsPhoto, PexelsVideo } from '@/api/pexels';

/**
 * Hand-picked stock pictures and clips, sorted by the kind of business a site is for.
 *
 * Only references are kept here (Pexels id, creator, page, alt text). The files stay on Pexels
 * until a user adds one, and that goes through the existing stock import by id.
 * Licence: https://www.pexels.com/license/ (free for commercial use, credit appreciated but not
 * required; the files must not be sold or passed on as a stock library of our own).
 */
export type StockLibraryCategory = {
  id: string;
  label: string;
  /** Words used for the live Pexels search when the user wants more than the ready set. */
  searchTerm: string;
  photos: PexelsPhoto[];
  videos: PexelsVideo[];
};

function photo(id: number, width: number, height: number, photographer: string, photographerUrl: string, page: string, alt: string): PexelsPhoto {
  const base = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`;
  const sized = (params: string) => `${base}?auto=compress&cs=tinysrgb&${params}`;
  return {
    id,
    width,
    height,
    url: page,
    photographer,
    photographer_url: photographerUrl,
    alt,
    src: {
      original: base,
      large2x: sized('w=1880'),
      large: sized('w=940'),
      medium: sized('w=640'),
      small: sized('w=350'),
      portrait: sized('fit=crop&w=800&h=1200'),
      landscape: sized('fit=crop&w=1200&h=627'),
      tiny: sized('w=280'),
    },
  };
}

function video(id: number, width: number, height: number, duration: number, creator: string, creatorUrl: string, page: string, file: string, title: string, stillName = `pexels-photo-${id}`): PexelsVideo {
  return {
    id,
    width,
    height,
    duration,
    url: page,
    title,
    image: `https://images.pexels.com/videos/${id}/${stillName}.jpeg?auto=compress&cs=tinysrgb&w=640`,
    user: { id: 0, name: creator, url: creatorUrl },
    video_files: [{ id, quality: 'hd', file_type: 'video/mp4', link: file }],
  };
}

/** The first photo in each category is the best wide banner for that business. */
export const STOCK_LIBRARY: StockLibraryCategory[] = [
  {
    id: 'food',
    label: 'Food and restaurants',
    searchTerm: 'restaurant food',
    photos: [
      photo(5865422, 5425, 3617, 'Rachel Claire', 'https://www.pexels.com/@rachel-claire/', 'https://www.pexels.com/photo/modern-style-restaurant-interior-5865422/', 'Stylish modern restaurant interior with elegant furniture and minimalist decor'),
      photo(4350090, 5939, 3959, 'Ketut Subiyanto', 'https://www.pexels.com/@ketut-subiyanto/', 'https://www.pexels.com/photo/glad-waitress-serving-food-to-customer-4350090/', 'Waitress serving food to a guest in a cozy, plant-filled restaurant'),
      photo(25809277, 6720, 4480, 'Matheus Bertelli', 'https://www.pexels.com/@bertellifotografia/', 'https://www.pexels.com/photo/waiter-carrying-plates-with-salad-25809277/', 'Waiter serving salads to a group of diners in a lively restaurant'),
      photo(36729512, 3800, 2138, 'Vitaly Gariev', 'https://www.pexels.com/@silverkblack/', 'https://www.pexels.com/photo/young-adults-dining-in-a-modern-cafe-36729512/', 'Friendly waiter serving food to young adults in a modern cafe'),
      photo(6213723, 3456, 5184, 'Vladimir Gladkov', 'https://www.pexels.com/@vovkapanda/', 'https://www.pexels.com/photo/person-holding-stainless-steel-cooking-pot-6213723/', "Chef's hands stirring sauce in a steaming steel pan"),
      photo(2097522, 3984, 2656, 'Madison Inouye', 'https://www.pexels.com/@mdsnmdsnmdsn/', 'https://www.pexels.com/photo/croissants-and-muffins-displayed-at-a-bakery-2097522/', 'Fresh croissants and muffins on display at a bakery'),
      photo(34307855, 4543, 3033, 'Novkov Visuals', 'https://www.pexels.com/@novkov-visuals/', 'https://www.pexels.com/photo/elegant-buffet-spread-with-salmon-and-fruit-34307855/', 'Catering buffet with smoked salmon, fresh fruit and cheese platters'),
    ],
    videos: [video(39498947, 3840, 2160, 21, 'Oğuzhan Kara', 'https://www.pexels.com/@karaoguzhann/', 'https://www.pexels.com/video/chef-prepares-dish-in-professional-kitchen-setting-39498947/', 'https://videos.pexels.com/video-files/39498947/16826520_2560_1440_50fps.mp4', 'Chef pouring sauce over a dish with fresh herbs in a kitchen'), video(6683741, 3840, 2160, 10, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/video/woman-working-at-cafeteria-6683741/', 'https://videos.pexels.com/video-files/6683741/6683741-uhd_2560_1440_25fps.mp4', 'Woman barista preparing coffee in a modern cafe')],
  },
  {
    id: 'health',
    label: 'Health and clinics',
    searchTerm: 'clinic doctor patient',
    photos: [
      photo(8459996, 5707, 3805, 'Los Muertos Crew', 'https://www.pexels.com/@cristian-rojas/', 'https://www.pexels.com/photo/waiting-room-in-a-hospital-8459996/', 'Bright, clean medical waiting room with modern seating'),
      photo(7108318, 5473, 3654, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/photo/couple-during-registration-in-clinic-7108318/', 'Patients registering with staff at a bright clinic reception'),
      photo(39192384, 3840, 2160, 'Vitaly Gariev', 'https://www.pexels.com/@silverkblack/', 'https://www.pexels.com/photo/doctor-consulting-patient-in-modern-office-39192384/', 'Female doctor consulting a patient in a modern office'),
      photo(5214992, 4000, 2667, 'Antoni Shkraba', 'https://www.pexels.com/@shkrabaanthony/', 'https://www.pexels.com/photo/doctor-checking-the-heart-of-a-woman-5214992/', 'Doctor examining a patient with a stethoscope'),
      photo(6303643, 4000, 5780, 'Klaus Nielsen', 'https://www.pexels.com/@klaus-nielsen/', 'https://www.pexels.com/photo/doctor-communicating-with-black-patient-in-hallway-of-hospital-6303643/', 'Doctor in blue scrubs talking with a patient in a hospital hallway'),
      photo(8413334, 5844, 3896, 'SHVETS production', 'https://www.pexels.com/@shvets-production/', 'https://www.pexels.com/photo/female-dentist-doing-an-examination-on-her-elderly-patient-8413334/', 'Female dentist examining an elderly patient in a bright dental office'),
      photo(6627325, 6720, 4480, 'kaboompics.com', 'https://www.pexels.com/@karola-g/', 'https://www.pexels.com/photo/dentist-having-a-discussion-with-a-patient-6627325/', 'Dentist in scrubs explaining a procedure to a patient'),
      photo(7345474, 4000, 6000, 'Antoni Shkraba', 'https://www.pexels.com/@shkrabaanthony/', 'https://www.pexels.com/photo/woman-and-man-with-sphygmomanometer-7345474/', "Healthcare worker checking an elderly man's blood pressure in a cozy room"),
    ],
    videos: [video(5406112, 3840, 2160, 16, 'Tima Miroshnichenko', 'https://www.pexels.com/@tima-miroshnichenko/', 'https://www.pexels.com/video/a-female-doctor-holding-a-tablet-5406112/', 'https://videos.pexels.com/video-files/5406112/5406112-uhd_2560_1440_25fps.mp4', 'Female doctor with a stethoscope using a tablet'), video(7802994, 1920, 1078, 21, 'Nadezhda Moryak', 'https://www.pexels.com/@nadezhda-moryak/', 'https://www.pexels.com/video/a-dentist-talking-to-her-patient-7802994/', 'https://videos.pexels.com/video-files/7802994/7802994-hd_1920_1078_30fps.mp4', 'Dentist talking to her patient in a dental clinic')],
  },
  {
    id: 'fitness',
    label: 'Fitness and yoga',
    searchTerm: 'gym fitness',
    photos: [
      photo(17227607, 5168, 3448, 'hi room', 'https://www.pexels.com/@hiroom/', 'https://www.pexels.com/photo/empty-interior-of-gym-17227607/', 'Spacious empty gym with fitness equipment and natural light'),
      photo(8436610, 6000, 4000, 'Yan Krukau', 'https://www.pexels.com/@yankrukov/', 'https://www.pexels.com/photo/people-in-a-yoga-class-8436610/', 'Diverse group of adults holding yoga poses in an indoor class'),
      photo(8436768, 5764, 3843, 'Yan Krukau', 'https://www.pexels.com/@yankrukov/', 'https://www.pexels.com/photo/photo-of-women-doing-yoga-8436768/', 'Three women meditating in an indoor yoga class'),
      photo(6455906, 6000, 4000, 'Julia Larson', 'https://www.pexels.com/@julia-larson/', 'https://www.pexels.com/photo/professional-trainer-instructing-black-woman-doing-exercises-with-dumbbell-6455906/', 'Trainer guiding a woman lifting a dumbbell in a modern gym'),
      photo(6922177, 3617, 5419, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/a-woman-training-an-elderly-man-6922177/', 'Elderly man doing dumbbell curls with a personal trainer'),
      photo(40006615, 4912, 3264, 'Firman Marek_Brew', 'https://www.pexels.com/@firman-marek_brew-2148918143/', 'https://www.pexels.com/photo/woman-exercising-on-treadmill-in-modern-gym-40006615/', 'Young woman on a treadmill in a modern gym with bright windows'),
    ],
    videos: [video(8480625, 1920, 1080, 19, 'Yan Krukau', 'https://www.pexels.com/@yankrukov/', 'https://www.pexels.com/video/women-in-a-yoga-class-8480625/', 'https://videos.pexels.com/video-files/8480625/8480625-hd_1920_1080_25fps.mp4', 'Diverse group meditating in a calm indoor yoga class'), video(37536686, 1920, 1080, 21, 'Dishant Babariya', 'https://www.pexels.com/@dsbabariya/', 'https://www.pexels.com/video/modern-gym-interior-with-fitness-equipment-37536686/', 'https://videos.pexels.com/video-files/37536686/15905003_1920_1080_25fps.mp4', 'Modern gym interior with fitness equipment under LED lights')],
  },
  {
    id: 'beauty',
    label: 'Beauty and salons',
    searchTerm: 'beauty salon',
    photos: [
      photo(7195805, 7360, 4912, 'Max Vakhtbovych', 'https://www.pexels.com/@artbovich/', 'https://www.pexels.com/photo/backwash-chairs-in-modern-beauty-salon-7195805/', 'Backwash chairs in a modern hair salon interior'),
      photo(9146943, 4032, 3024, 'Лена Gromakova', 'https://www.pexels.com/@gromakova-92378617/', 'https://www.pexels.com/photo/interior-of-hairdresser-saloon-9146943/', 'Spacious hair salon with empty chairs, mirrors and elegant lighting'),
      photo(8834043, 6016, 4016, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/person-washing-the-hair-of-the-elderly-woman-8834043/', 'Older woman having her hair washed at a salon'),
      photo(7518736, 5436, 3629, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/photo/a-man-at-a-barbershop-7518736/', 'Barber attending to a client in a barbershop with exposed brick walls'),
      photo(36436447, 3936, 2624, 'Taiye Salawu', 'https://www.pexels.com/@taiyesalawu/', 'https://www.pexels.com/photo/relaxing-facial-treatment-in-abuja-spa-36436447/', 'Woman enjoying a facial mask treatment at a spa'),
      photo(9146381, 5893, 3929, 'Ron Lach', 'https://www.pexels.com/@ron-lach/', 'https://www.pexels.com/photo/person-getting-a-massage-9146381/', 'Therapist giving a foot massage in a modern spa'),
      photo(34930123, 4898, 3265, 'José Antonio Otegui Auzmendi', 'https://www.pexels.com/@jose-antonio-otegui-auzmendi-2150489988/', 'https://www.pexels.com/photo/professional-pedicure-session-at-a-salon-34930123/', 'Beauty technician giving a pedicure at a salon'),
      photo(10028673, 5472, 3648, 'Deni Priyo', 'https://www.pexels.com/@deni-priyo-3550015/', 'https://www.pexels.com/photo/close-up-of-women-hairdressing-10028673/', 'Close-up of a stylist drying long hair with a hairdryer and brush'),
    ],
    videos: [video(4264878, 3840, 2160, 15, 'Gustavo Fring', 'https://www.pexels.com/@gustavo-fring/', 'https://www.pexels.com/video/woman-getting-a-facial-4264878/', 'https://videos.pexels.com/video-files/4264878/4264878-uhd_2560_1440_30fps.mp4', 'Beautician applying a face mask during a spa facial'), video(8830509, 3840, 2160, 8, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/video/elderly-woman-having-her-haircut-8830509/', 'https://videos.pexels.com/video-files/8830509/8830509-uhd_2560_1440_25fps.mp4', 'Older woman getting a haircut in a modern salon'), video(7575397, 3840, 2160, 16, 'ArtHouse Studio', 'https://www.pexels.com/@arthousestudio/', 'https://www.pexels.com/video/woman-washing-hair-at-beauty-salon-7575397/', 'https://videos.pexels.com/video-files/7575397/7575397-uhd_2560_1440_24fps.mp4', 'Professional hair wash in a stylish salon')],
  },
  {
    id: 'education',
    label: 'Education and courses',
    searchTerm: 'students classroom',
    photos: [
      photo(12168815, 6000, 4000, 'Ali Ahmad DANESH', 'https://www.pexels.com/@ali-ahmad-danesh-177079090/', 'https://www.pexels.com/photo/empty-seats-in-a-classroom-12168815/', 'Bright empty classroom with wooden tables and chairs'),
      photo(8422126, 5192, 3466, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/photo/teachers-with-their-pupils-in-a-classroom-8422126/', 'Diverse group of preschool children with their teachers in a classroom'),
      photo(8087861, 5897, 3357, 'Artem Podrez', 'https://www.pexels.com/@artempodrez/', 'https://www.pexels.com/photo/children-raising-their-hands-8087861/', 'Preschool class taking part in an activity led by a cheerful teacher'),
      photo(8535214, 4200, 2804, 'Ksenia Chernaya', 'https://www.pexels.com/@kseniachernaya/', 'https://www.pexels.com/photo/a-woman-teaching-arts-to-preschoolers-8535214/', 'Teacher guiding children in a watercolour painting session'),
      photo(31367502, 2916, 1944, 'Yusuf Çelik', 'https://www.pexels.com/@zandatsu/', 'https://www.pexels.com/photo/diverse-university-students-in-lecture-hall-31367502/', 'Diverse university students attending class in a modern lecture hall'),
      photo(8199558, 6000, 4000, 'Yan Krukau', 'https://www.pexels.com/@yankrukov/', 'https://www.pexels.com/photo/group-of-people-sitting-on-chair-in-front-of-table-8199558/', 'Diverse group of students studying together in a university library'),
      photo(7972311, 6000, 4000, 'George Pak', 'https://www.pexels.com/@george-pak/', 'https://www.pexels.com/photo/a-group-of-students-studying-7972311/', 'Students working on a project outside a university building'),
      photo(5553049, 5925, 3950, 'Armin Rimoldi', 'https://www.pexels.com/@armin-rimoldi/', 'https://www.pexels.com/photo/positive-multiethnic-students-using-laptop-for-studies-5553049/', 'Two university students studying outdoors with a laptop and notes'),
    ],
    videos: [video(8342243, 3840, 2160, 14, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/video/students-raising-their-hands-8342243/', 'https://videos.pexels.com/video-files/8342243/8342243-uhd_2560_1440_25fps.mp4', 'Students raising their hands in a classroom'), video(8199379, 1920, 1080, 12, 'Yan Krukau', 'https://www.pexels.com/@yankrukov/', 'https://www.pexels.com/video/students-talking-in-library-8199379/', 'https://videos.pexels.com/video-files/8199379/8199379-hd_1920_1080_25fps.mp4', 'Group of students discussing books in a university library')],
  },
  {
    id: 'home-services',
    label: 'Home services',
    searchTerm: 'home repair',
    photos: [
      photo(36035073, 5344, 3563, 'Valentin Ivantsov', 'https://www.pexels.com/@valentin-ivantsov-2154772556/', 'https://www.pexels.com/photo/modern-interior-kitchen-under-renovation-36035073/', 'Spacious kitchen under renovation with a ladder and tools'),
      photo(27928761, 4032, 3024, 'ranjeet .', 'https://www.pexels.com/@ranjeet-860714737/', 'https://www.pexels.com/photo/a-man-is-working-on-an-electrical-panel-27928761/', 'Electrician using a drill on an indoor electrical panel'),
      photo(8486978, 3888, 5184, 'Kindel Media', 'https://www.pexels.com/@kindelmedia/', 'https://www.pexels.com/photo/handywoman-holding-a-plumbers-wrench-8486978/', "Confident handywoman in safety gear holding a plumber's wrench"),
      photo(29226620, 6000, 4000, 'Sergei Starostin', 'https://www.pexels.com/@sejio402/', 'https://www.pexels.com/photo/professional-plumber-installing-a-radiator-pipe-29226620/', 'Close-up of a plumber installing a radiator pipe'),
      photo(6195949, 5686, 3791, 'Tima Miroshnichenko', 'https://www.pexels.com/@tima-miroshnichenko/', 'https://www.pexels.com/photo/a-close-up-shot-of-a-person-using-a-vacuum-cleaner-6195949/', 'Professional cleaner vacuuming the floor of a modern living room'),
      photo(38936338, 8192, 5464, 'Magda Ehlers', 'https://www.pexels.com/@magda-ehlers-pexels/', 'https://www.pexels.com/photo/gardener-trimming-hedges-with-pruning-shears-38936338/', 'Close-up of a gardener in blue uniform trimming a hedge with shears'),
      photo(6474133, 5937, 3958, 'Tima Miroshnichenko', 'https://www.pexels.com/@tima-miroshnichenko/', 'https://www.pexels.com/photo/man-in-white-dress-shirt-and-black-pants-holding-a-spray-hose-6474133/', 'Man spray-painting a wall while renovating a room'),
    ],
    videos: [video(8488111, 3840, 2160, 8, 'Kindel Media', 'https://www.pexels.com/@kindelmedia/', 'https://www.pexels.com/video/handywoman-hammering-nail-on-a-wall-8488111/', 'https://videos.pexels.com/video-files/8488111/8488111-uhd_2560_1440_30fps.mp4', 'Female construction worker hammering on a wooden structure', 'adult-arts-and-crafts-black-woman-blue-collar-8488111'), video(7640956, 4096, 2160, 17, 'MART PRODUCTION', 'https://www.pexels.com/@mart-production/', 'https://www.pexels.com/video/man-wiping-glass-7640956/', 'https://videos.pexels.com/video-files/7640956/7640956-uhd_2732_1440_25fps.mp4', 'Man cleaning a window at home with a spray bottle and towel')],
  },
  {
    id: 'real-estate',
    label: 'Real estate',
    searchTerm: 'real estate house',
    photos: [
      photo(6422939, 4688, 3125, 'Get Lost Mike', 'https://www.pexels.com/@michaelgaultphotos/', 'https://www.pexels.com/photo/house-exterior-during-daytime-6422939/', 'Modern suburban house with a landscaped front yard in daylight'),
      photo(8815820, 6016, 4016, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/man-in-a-suit-standing-at-the-bottom-of-a-staircase-8815820/', 'Realtor giving buyers a house tour on the stairs of a modern home'),
      photo(8292826, 4500, 3000, 'RDNE Stock project', 'https://www.pexels.com/@rdne/', 'https://www.pexels.com/photo/woman-showing-the-inside-of-house-to-a-man-8292826/', 'Estate agent showing a buyer the inside of a new home'),
      photo(7937330, 6016, 4016, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/photo/real-estate-agent-showing-apartment-to-couple-7937330/', "Estate agent talking a couple through a home's features"),
      photo(8082242, 7360, 4912, 'Max Vakhtbovych', 'https://www.pexels.com/@artbovich/', 'https://www.pexels.com/photo/interior-design-of-room-8082242/', 'Bright modern living room with a blue couch and natural light'),
      photo(4946844, 3861, 2574, 'Maria Orlova', 'https://www.pexels.com/@orlovamaria/', 'https://www.pexels.com/photo/modern-residential-buildings-in-sunlight-4946844/', 'Contemporary homes with balconies beside green trees on a sunny day'),
      photo(6579997, 4160, 6240, 'cottonbro studio', 'https://www.pexels.com/@cottonbro/', 'https://www.pexels.com/photo/hands-woman-table-design-6579997/', 'Hands choosing colour and textile samples for an interior design, from above'),
    ],
    videos: [video(7578554, 3840, 2160, 10, 'Kindel Media', 'https://www.pexels.com/@kindelmedia/', 'https://www.pexels.com/video/video-of-a-house-interior-7578554/', 'https://videos.pexels.com/video-files/7578554/7578554-uhd_2560_1440_30fps.mp4', 'Interior of a modern house', 'apartment-architecture-at-home-bed-7578554'), video(38306209, 1920, 1080, 15, 'Jakub Zerdzicki', 'https://www.pexels.com/@jakubzerdzicki/', 'https://www.pexels.com/video/aerial-view-of-suburban-residential-area-38306209/', 'https://videos.pexels.com/video-files/38306209/16265408_1920_1080_25fps.mp4', 'Aerial view of a suburban residential area', 'aerial-architecture-area-building-38306209')],
  },
  {
    id: 'professional',
    label: 'Professional services',
    searchTerm: 'business meeting',
    photos: [
      photo(1181738, 5760, 3840, 'Christina Morillo', 'https://www.pexels.com/@divinetechygirl/', 'https://www.pexels.com/photo/five-people-having-conversation-1181738/', 'Diverse group of professionals meeting in a modern office'),
      photo(8463151, 6144, 3456, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/colleagues-in-an-office-8463151/', 'Executives in a business meeting in a modern conference room'),
      photo(8112166, 5752, 3840, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/photo/clients-and-lawyer-in-an-office-8112166/', 'Lawyer meeting clients in an elegant office to discuss documents'),
      photo(5668492, 6000, 4000, 'Sora Shimazaki', 'https://www.pexels.com/@sora-shimazaki/', 'https://www.pexels.com/photo/group-of-coworkers-discussing-business-strategy-5668492/', 'Colleagues in formal clothes at a table with a laptop and documents'),
      photo(12903171, 4000, 6000, 'Mizuno K', 'https://www.pexels.com/@mizunokozuki/', 'https://www.pexels.com/photo/employees-discussing-paperwork-together-12903171/', 'Two professionals reviewing documents together in a modern office'),
    ],
    videos: [video(7552490, 1920, 1080, 19, 'Vlada Karpovich', 'https://www.pexels.com/@vlada-karpovich/', 'https://www.pexels.com/video/businessman-signing-papers-7552490/', 'https://videos.pexels.com/video-files/7552490/7552490-hd_1920_1080_25fps.mp4', 'Businessman signing papers'), video(7983982, 1920, 1080, 17, 'Thirdman', 'https://www.pexels.com/@thirdman/', 'https://www.pexels.com/video/colleagues-having-a-conversation-7983982/', 'https://videos.pexels.com/video-files/7983982/7983982-hd_1920_1080_25fps.mp4', 'Colleagues having a conversation in an office meeting'), video(8847933, 1920, 1080, 19, 'Mikhail Nilov', 'https://www.pexels.com/@mikhail-nilov/', 'https://www.pexels.com/video/professionals-looking-carefully-on-documents-8847933/', 'https://videos.pexels.com/video-files/8847933/8847933-hd_1920_1080_25fps.mp4', 'Professionals looking carefully at documents')],
  },
  {
    id: 'technology',
    label: 'Technology and software',
    searchTerm: 'software team',
    photos: [
      photo(7876739, 6720, 4480, 'kaboompics.com', 'https://www.pexels.com/@karola-g/', 'https://www.pexels.com/photo/colleagues-working-in-an-office-7876739/', 'Team collaborating on a project in a bright modern office'),
      photo(1181676, 6016, 4016, 'Christina Morillo', 'https://www.pexels.com/@divinetechygirl/', 'https://www.pexels.com/photo/woman-sitting-while-operating-macbook-pro-1181676/', 'Woman in headphones coding by large windows with city views'),
      photo(7550310, 6000, 4000, 'MART PRODUCTION', 'https://www.pexels.com/@mart-production/', 'https://www.pexels.com/photo/colleagues-busy-using-their-laptops-7550310/', 'Diverse colleagues working together on laptops in an office'),
      photo(3277808, 3960, 2640, 'Canva Studio', 'https://www.pexels.com/@canvastudio/', 'https://www.pexels.com/photo/four-people-using-laptop-computers-and-smartphone-3277808/', 'Top view of a team working around laptops and sharing ideas'),
      photo(19805876, 6001, 4001, 'Naboth Otieno', 'https://www.pexels.com/@naboth-otieno-83498565/', 'https://www.pexels.com/photo/man-working-on-computer-in-an-office-19805876/', 'Man coding on a desktop and laptop in an office'),
    ],
    videos: [video(8632602, 3840, 2160, 8, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/video/people-programming-on-a-computer-8632602/', 'https://videos.pexels.com/video-files/8632602/8632602-uhd_2560_1440_25fps.mp4', 'People programming on a computer'), video(8266171, 3840, 2160, 7, 'ArtHouse Studio', 'https://www.pexels.com/@arthousestudio/', 'https://www.pexels.com/video/programmer-using-a-laptop-8266171/', 'https://videos.pexels.com/video-files/8266171/8266171-uhd_2560_1440_25fps.mp4', 'Programmer using a laptop', 'access-business-computer-concentration-8266171')],
  },
  {
    id: 'retail',
    label: 'Shops, crafts and pets',
    searchTerm: 'small shop',
    photos: [
      photo(1827130, 5472, 3648, 'Zhanzat Mamytova', 'https://www.pexels.com/@zhanzat/', 'https://www.pexels.com/photo/room-filled-with-clothes-1827130/', 'Boutique interior with clothing, textiles and decor in warm tones'),
      photo(8387807, 6720, 4480, 'Ron Lach', 'https://www.pexels.com/@ron-lach/', 'https://www.pexels.com/photo/person-in-yellow-long-sleeve-shirt-holding-clothes-with-hangers-8387807/', 'Hands choosing colourful sweaters from a clothing rack in a boutique'),
      photo(7857559, 5779, 3858, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/female-business-partners-preparing-parcels-7857559/', 'Two women packing order boxes in a fashion boutique'),
      photo(6169156, 6000, 4000, 'Tima Miroshnichenko', 'https://www.pexels.com/@tima-miroshnichenko/', 'https://www.pexels.com/photo/male-employee-holding-a-pacel-6169156/', 'Man in a warehouse managing online orders with a tablet and parcel'),
      photo(6764299, 5473, 3654, 'Pavel Danilyuk', 'https://www.pexels.com/@pavel-danilyuk/', 'https://www.pexels.com/photo/woman-holding-a-vase-with-flowers-6764299/', 'Flower shop owner handing a bouquet to a customer'),
      photo(5409741, 4000, 6000, 'Amina Filkins', 'https://www.pexels.com/@amina-filkins/', 'https://www.pexels.com/photo/multiracial-women-working-together-in-floral-shop-5409741/', 'Two florists smiling over notes in a flower shop'),
      photo(19145879, 7360, 4912, 'Goochie Poochie Grooming', 'https://www.pexels.com/@goochie-poochie/', 'https://www.pexels.com/photo/groomer-brushing-a-dog-19145879/', 'Professional groomer brushing a Cocker Spaniel'),
      photo(8475204, 6016, 4016, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/men-wearing-apron-smiling-together-8475204/', 'Two smiling store owners in aprons in a local grocery store'),
    ],
    videos: [video(5399641, 3840, 2160, 7, 'Amina Filkins', 'https://www.pexels.com/@amina-filkins/', 'https://www.pexels.com/video/florists-arranging-flowers-5399641/', 'https://videos.pexels.com/video-files/5399641/5399641-uhd_2560_1440_25fps.mp4', 'Woman arranging fresh flowers in a florist shop'), video(8387356, 4096, 2160, 24, 'Ron Lach', 'https://www.pexels.com/@ron-lach/', 'https://www.pexels.com/video/a-shop-assistant-showing-dresses-to-a-customer-8387356/', 'https://videos.pexels.com/video-files/8387356/8387356-uhd_2732_1440_25fps.mp4', 'Shop assistant showing dresses to a customer in a boutique')],
  },
  {
    id: 'travel-events',
    label: 'Travel and events',
    searchTerm: 'travel event',
    photos: [
      photo(8869342, 5931, 3954, 'MART PRODUCTION', 'https://www.pexels.com/@mart-production/', 'https://www.pexels.com/photo/couple-backpackers-walking-on-an-asphalt-road-8869342/', 'Two backpackers walking an empty road through a sandy desert'),
      photo(5378703, 3500, 2333, 'cottonbro studio', 'https://www.pexels.com/@cottonbro/', 'https://www.pexels.com/photo/people-at-front-desk-5378703/', 'Guests talking at a hotel reception desk'),
      photo(3770107, 7680, 5120, 'Andrea Piacquadio', 'https://www.pexels.com/@olly/', 'https://www.pexels.com/photo/hotel-servant-carrying-coffee-to-guest-3770107/', "Smiling hotel waiter bringing coffee to a guest's room"),
      photo(4901993, 6000, 4000, 'Ketut Subiyanto', 'https://www.pexels.com/@ketut-subiyanto/', 'https://www.pexels.com/photo/women-with-backpacks-on-train-station-4901993/', 'Two smiling women with backpacks walking through a railway station'),
      photo(26975888, 7995, 5333, 'Josh Withers', 'https://www.pexels.com/@hellojoshwithers/', 'https://www.pexels.com/photo/wedding-reception-table-set-on-grass-field-26975888/', 'Outdoor wedding reception table with flowers and string lights'),
      photo(3984830, 5760, 3840, 'Gustavo Fring', 'https://www.pexels.com/@gustavo-fring/', 'https://www.pexels.com/photo/man-in-black-suit-playing-saxophone-3984830/', 'Jazz band playing live on stage with a saxophonist'),
    ],
    videos: [
      video(4879995, 3840, 2160, 5, 'Ketut Subiyanto', 'https://www.pexels.com/@ketut-subiyanto/', 'https://www.pexels.com/video/two-women-walking-on-railway-platform-4879995/', 'https://videos.pexels.com/video-files/4879995/4879995-uhd_2560_1440_25fps.mp4', 'Two women with backpacks walking on a railway platform'),
      video(39846486, 1920, 1080, 9, 'Mir Burhan', 'https://www.pexels.com/@mir-burhan-859107805/', 'https://www.pexels.com/video/elegant-indoor-wedding-reception-setup-39846486/', 'https://videos.pexels.com/video-files/39846486/16997895_1920_1080_50fps.mp4', 'Indoor wedding reception setup with floral arrangements'),
      video(39693412, 3840, 2160, 13, 'LayG Traveller', 'https://www.pexels.com/@layg-traveller-593127578/', 'https://www.pexels.com/video/luxurious-hotel-lobby-in-chongzuo-china-39693412/', 'https://videos.pexels.com/video-files/39693412/16930196_2560_1440_50fps.mp4', 'Elegant modern hotel lobby', 'best-hotels-in-chongzuo-china-hotel-experience-china-tourism-china-travel-vlog-39693412'),
    ],
  },
  {
    id: 'community',
    label: 'Charity and community',
    searchTerm: 'volunteers community',
    photos: [
      photo(6591165, 5085, 3390, 'cottonbro studio', 'https://www.pexels.com/@cottonbro/', 'https://www.pexels.com/photo/volunteers-boxing-foods-to-be-distributed-6591165/', 'Diverse group of volunteers packing food donations indoors'),
      photo(37487180, 5184, 3888, 'Gene Samit', 'https://www.pexels.com/@gene-samit-546626702/', 'https://www.pexels.com/photo/lush-community-garden-in-washington-crossing-37487180/', 'Community garden with raised beds on a sunny day'),
      photo(9034660, 3495, 5242, 'Ron Lach', 'https://www.pexels.com/@ron-lach/', 'https://www.pexels.com/photo/people-collecting-plastic-trash-on-a-sandy-beach-9034660/', 'Diverse group of volunteers cleaning up a sandy beach'),
      photo(36713461, 3840, 2160, 'Vitaly Gariev', 'https://www.pexels.com/@silverkblack/', 'https://www.pexels.com/photo/volunteers-organizing-community-cleanup-event-36713461/', 'Volunteers checking the schedule at an outdoor cleanup'),
      photo(33352121, 4000, 5328, 'Justyn Abacajan', 'https://www.pexels.com/@justyn-abacajan-988605963/', 'https://www.pexels.com/photo/joyful-gardening-in-cebu-city-philippines-33352121/', 'Two smiling women gardening together'),
      photo(7658779, 6016, 4016, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/photo/man-and-woman-harvesting-at-a-vegetable-garden-7658779/', 'Cheerful senior couple harvesting vegetables in a sunny garden'),
      photo(3884170, 6980, 4630, 'Andrea Piacquadio', 'https://www.pexels.com/@olly/', 'https://www.pexels.com/photo/cheerful-young-women-sitting-together-with-books-at-table-in-light-room-3884170/', 'Three young women discussing books at a table in a bright room'),
    ],
    videos: [video(7655277, 3840, 2160, 11, 'Kampus Production', 'https://www.pexels.com/@kampus/', 'https://www.pexels.com/video/elderly-people-gardening-together-7655277/', 'https://videos.pexels.com/video-files/7655277/uhd_25fps.mp4', 'Senior couple harvesting vegetables together in a garden'), video(6646609, 1920, 1080, 8, 'RDNE Stock project', 'https://www.pexels.com/@rdne/', 'https://www.pexels.com/video/volunteers-looking-at-photographs-with-elderly-man-6646609/', 'https://videos.pexels.com/video-files/6646609/6646609-hd_1920_1080_30fps.mp4', 'Volunteers looking at photographs with an elderly man')],
  },
];

export function findStockLibraryCategory(id: string): StockLibraryCategory | undefined {
  return STOCK_LIBRARY.find((category) => category.id === id);
}
