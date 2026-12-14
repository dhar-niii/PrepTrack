/**
 * Canonical syllabus catalog separated by JEE Main, JEE Advanced, and NEET,
 * with real chapter names and topic checklists.
 */

export const SYLLABUS_TRACKS = ['JEE Main', 'JEE Advanced', 'NEET'];

function withTopics(chapters) {
  return chapters.map((ch) => ({
    ...ch,
    topics: ch.topics.map((title, idx) => ({
      id: `${ch.id}-t${idx + 1}`,
      title,
    })),
  }));
}

export const SYLLABUS_CATALOG = {
  'JEE Main': withTopics([
    // Physics
    { id: 'jm-phy-units', exam: 'JEE Main', subject: 'Physics', unit: 'General Physics', title: 'Units, Dimensions & Errors', weightage: 'High', topics: ['SI Units & Dimensional Analysis', 'Significant Figures', 'Error Propagation & Vernier/Screw Gauge'] },
    { id: 'jm-phy-kinematics', exam: 'JEE Main', subject: 'Physics', unit: 'Mechanics', title: 'Kinematics & Relative Motion', weightage: 'Medium', topics: ['1D Motion & Graphs', 'Projectile Motion', 'Relative Velocity in 2D'] },
    { id: 'jm-phy-nlm', exam: 'JEE Main', subject: 'Physics', unit: 'Mechanics', title: 'Laws of Motion & Friction', weightage: 'High', topics: ['Free Body Diagrams & Constraints', 'Static & Kinetic Friction', 'Circular Motion Dynamics'] },
    { id: 'jm-phy-wpe', exam: 'JEE Main', subject: 'Physics', unit: 'Mechanics', title: 'Work, Energy & Power', weightage: 'High', topics: ['Work-Energy Theorem', 'Conservation of Mechanical Energy', 'Vertical Circular Motion & Power'] },
    { id: 'jm-phy-rotation', exam: 'JEE Main', subject: 'Physics', unit: 'Mechanics', title: 'Rotational Motion', weightage: 'High', topics: ['Moment of Inertia & Parallel/Perpendicular Axes', 'Torque & Angular Momentum Conservation', 'Rolling Without Slipping'] },
    { id: 'jm-phy-gravitation', exam: 'JEE Main', subject: 'Physics', unit: 'Mechanics', title: 'Gravitation', weightage: 'Medium', topics: ['Newton Law & Field/Potential', 'Variation of g', 'Orbital & Escape Velocity'] },
    { id: 'jm-phy-thermo', exam: 'JEE Main', subject: 'Physics', unit: 'Thermal Physics', title: 'Thermodynamics & KTG', weightage: 'High', topics: ['Kinetic Theory of Gases & Degrees of Freedom', 'First Law & Thermodynamic Processes', 'Carnot Engine & Second Law'] },
    { id: 'jm-phy-electrostatics', exam: 'JEE Main', subject: 'Physics', unit: 'Electrodynamics', title: 'Electrostatics & Capacitance', weightage: 'High', topics: ['Coulomb Law & Electric Field', 'Gauss Law & Electric Potential', 'Capacitors & Dielectrics'] },
    { id: 'jm-phy-current', exam: 'JEE Main', subject: 'Physics', unit: 'Electrodynamics', title: 'Current Electricity', weightage: 'High', topics: ['Ohm Law, Drift Velocity & Resistivity', 'Kirchhoff Rules & Equivalent Resistance', 'Wheatstone Bridge, Meter Bridge & Potentiometer'] },
    { id: 'jm-phy-magnetism', exam: 'JEE Main', subject: 'Physics', unit: 'Electrodynamics', title: 'Magnetic Effects & EMI', weightage: 'High', topics: ['Biot-Savart & Ampere Law', 'Lorentz Force & Moving Coil Galvanometer', 'Faraday Law, Lenz Law & Self/Mutual Inductance'] },
    { id: 'jm-phy-optics', exam: 'JEE Main', subject: 'Physics', unit: 'Optics', title: 'Ray & Wave Optics', weightage: 'High', topics: ['Reflection, Refraction & Lens Maker Formula', 'Prism & Optical Instruments', 'YDSE, Diffraction & Polarization'] },
    { id: 'jm-phy-modern', exam: 'JEE Main', subject: 'Physics', unit: 'Modern Physics', title: 'Dual Nature, Atoms & Nuclei', weightage: 'High', topics: ['Photoelectric Effect & de Broglie Wavelength', 'Bohr Model & Hydrogen Spectrum', 'Radioactive Decay & Mass Defect'] },
    { id: 'jm-phy-semiconductors', exam: 'JEE Main', subject: 'Physics', unit: 'Electronics', title: 'Semiconductors & Logic Gates', weightage: 'High', topics: ['p-n Junction Diode & Rectifiers', 'Zener Diode Voltage Regulation', 'Logic Gates (AND, OR, NOT, NAND, NOR)'] },

    // Chemistry
    { id: 'jm-chem-mole', exam: 'JEE Main', subject: 'Chemistry', unit: 'Physical', title: 'Mole Concept & Atomic Structure', weightage: 'High', topics: ['Stoichiometry & Limiting Reagent', 'Concentration Terms (Molarity, Molality)', 'Quantum Numbers & Electronic Configuration'] },
    { id: 'jm-chem-thermo', exam: 'JEE Main', subject: 'Chemistry', unit: 'Physical', title: 'Chemical Thermodynamics', weightage: 'High', topics: ['Enthalpy, Hess Law & Bond Energies', 'Entropy & Gibbs Free Energy', 'Spontaneity Criteria'] },
    { id: 'jm-chem-eq', exam: 'JEE Main', subject: 'Chemistry', unit: 'Physical', title: 'Chemical & Ionic Equilibrium', weightage: 'High', topics: ['Kp, Kc & Le Chatelier Principle', 'pH of Acids/Bases & Buffer Solutions', 'Solubility Product (Ksp)'] },
    { id: 'jm-chem-electro', exam: 'JEE Main', subject: 'Chemistry', unit: 'Physical', title: 'Solutions, Electrochemistry & Kinetics', weightage: 'High', topics: ['Raoult Law & Colligative Properties', 'Nernst Equation & Conductance', 'Rate Law, Order & Arrhenius Equation'] },
    { id: 'jm-chem-bonding', exam: 'JEE Main', subject: 'Chemistry', unit: 'Inorganic', title: 'Chemical Bonding & Periodicity', weightage: 'High', topics: ['Periodic Trends (IE, EA, EN)', 'VSEPR Theory & Hybridization', 'Molecular Orbital Theory & Hydrogen Bonding'] },
    { id: 'jm-chem-coord', exam: 'JEE Main', subject: 'Chemistry', unit: 'Inorganic', title: 'Coordination Compounds & d/f-Block', weightage: 'High', topics: ['IUPAC Nomenclature & Isomerism', 'Crystal Field Theory & Magnetic Moment', 'Lanthanoid Contraction & KMnO4/K2Cr2O7'] },
    { id: 'jm-chem-goc', exam: 'JEE Main', subject: 'Chemistry', unit: 'Organic', title: 'GOC, Isomerism & Hydrocarbons', weightage: 'High', topics: ['Inductive, Resonance & Hyperconjugation', 'Structural & Stereoisomerism', 'Alkanes, Alkenes & Alkynes Reactions'] },
    { id: 'jm-chem-carbonyls', exam: 'JEE Main', subject: 'Chemistry', unit: 'Organic', title: 'Oxygen & Nitrogen Functional Groups', weightage: 'High', topics: ['SN1/SN2 & E1/E2 Mechanisms', 'Aldol, Cannizzaro & Carbonyl Additions', 'Basicity of Amines & Diazonium Reactions'] },
    { id: 'jm-chem-biomol', exam: 'JEE Main', subject: 'Chemistry', unit: 'Organic', title: 'Biomolecules & Practical Organic', weightage: 'Medium', topics: ['Carbohydrates & Amino Acids', 'Nucleic Acids & Vitamins', 'Qualitative & Quantitative Organic Analysis'] },

    // Mathematics
    { id: 'jm-math-quad', exam: 'JEE Main', subject: 'Mathematics', unit: 'Algebra', title: 'Quadratic Equations & Complex Numbers', weightage: 'High', topics: ['Nature & Location of Roots', 'Argand Plane & Modulus/Argument', 'De Moivre Theorem & Cube Roots of Unity'] },
    { id: 'jm-math-seq', exam: 'JEE Main', subject: 'Mathematics', unit: 'Algebra', title: 'Sequences, Series & Binomial Theorem', weightage: 'High', topics: ['AP, GP, HP & AM-GM Inequality', 'Method of Differences', 'General & Middle Term in Binomial Expansion'] },
    { id: 'jm-math-matrices', exam: 'JEE Main', subject: 'Mathematics', unit: 'Algebra', title: 'Matrices, Determinants & Probability', weightage: 'High', topics: ['Adjoint, Inverse & System of Linear Equations', 'Conditional Probability & Bayes Theorem', 'Binomial Distribution'] },
    { id: 'jm-math-coord', exam: 'JEE Main', subject: 'Mathematics', unit: 'Coordinate Geometry', title: 'Straight Lines, Circles & Conics', weightage: 'High', topics: ['Forms of Straight Lines & Angle Bisectors', 'Tangents & Normals to Circle', 'Parabola, Ellipse & Hyperbola Standard Equations'] },
    { id: 'jm-math-calc-diff', exam: 'JEE Main', subject: 'Mathematics', unit: 'Calculus', title: 'Functions, Limits, Continuity & AOD', weightage: 'High', topics: ['Domain, Range & Inverse Functions', 'Standard Limits & L-Hopital Rule', 'Monotonicity, Maxima & Minima'] },
    { id: 'jm-math-calc-int', exam: 'JEE Main', subject: 'Mathematics', unit: 'Calculus', title: 'Integration, Area & Differential Equations', weightage: 'High', topics: ['Integration by Parts & Substitution', 'Definite Integral Properties (King Property)', 'Linear & Variable-Separable Differential Equations'] },
    { id: 'jm-math-vec3d', exam: 'JEE Main', subject: 'Mathematics', unit: 'Vectors & 3D', title: 'Vectors & 3D Geometry', weightage: 'High', topics: ['Dot & Cross Products', 'Shortest Distance Between Skew Lines', 'Equation of Line & Plane in 3D'] },
    { id: 'jm-math-stats', exam: 'JEE Main', subject: 'Mathematics', unit: 'Statistics', title: 'Statistics & Trigonometry', weightage: 'Medium', topics: ['Mean, Variance & Standard Deviation', 'Trigonometric Identities & Equations', 'Heights & Distances'] },
  ]),

  'JEE Advanced': withTopics([
    { id: 'ja-phy-mechanics', exam: 'JEE Advanced', subject: 'Physics', unit: 'Mechanics', title: 'Rigid Body Dynamics & Angular Momentum', weightage: 'High', topics: ['Instantaneous Axis of Rotation', 'Angular Impulse & Collision with Rotation', 'Toppling & Combined Translation-Rotation'] },
    { id: 'ja-phy-fluids', exam: 'JEE Advanced', subject: 'Physics', unit: 'Mechanics', title: 'Fluid Mechanics & Surface Tension', weightage: 'Medium', topics: ['Pascal Law & Buoyancy Stability', 'Bernoulli Equation & Efflux', 'Capillarity & Excess Pressure'] },
    { id: 'ja-phy-thermo', exam: 'JEE Advanced', subject: 'Physics', unit: 'Thermal Physics', title: 'First/Second Law & Heat Transfer', weightage: 'High', topics: ['Polytropic Processes & Molar Heat Capacity', 'Cyclic Process Efficiency', 'Conduction, Radiation & Newton Cooling'] },
    { id: 'ja-phy-electro', exam: 'JEE Advanced', subject: 'Physics', unit: 'Electrodynamics', title: 'Gauss Law, Dielectrics & RC Circuits', weightage: 'High', topics: ['Cavity Problems & Electric Dipole Interactions', 'Dielectric Slab Force & Energy', 'Transient RC Circuits'] },
    { id: 'ja-phy-emi', exam: 'JEE Advanced', subject: 'Physics', unit: 'Electrodynamics', title: 'Faraday Law, Inductance & AC Circuits', weightage: 'High', topics: ['Motional EMF & Induced Electric Field', 'LR & LC Oscillations', 'Resonance & Power Factor in LCR'] },
    { id: 'ja-phy-optics', exam: 'JEE Advanced', subject: 'Physics', unit: 'Optics', title: 'Refraction, Interference & YDSE Variations', weightage: 'High', topics: ['Combination of Lenses & Silvering', 'Thin Film Interference', 'Oblique Incidence & Slab Shift in YDSE'] },
    { id: 'ja-phy-modern', exam: 'JEE Advanced', subject: 'Physics', unit: 'Modern Physics', title: 'Photoelectric Effect, Bohr Model & Nuclear Decay', weightage: 'High', topics: ['Radiation Pressure & Photons', 'X-Rays (Continuous & Characteristic)', 'Parallel & Series Nuclear Decay'] },

    { id: 'ja-chem-atomic', exam: 'JEE Advanced', subject: 'Chemistry', unit: 'Physical', title: 'Quantum Numbers, Real Gases & Chemical Kinetics', weightage: 'High', topics: ['Radial & Angular Wavefunctions / Nodes', 'van der Waals Equation & Compressibility', 'Parallel, Sequential & Reversible Kinetics'] },
    { id: 'ja-chem-thermo-eq', exam: 'JEE Advanced', subject: 'Chemistry', unit: 'Physical', title: 'Thermodynamics, Ionic Equilibrium & Electrochemistry', weightage: 'High', topics: ['Entropy Changes in Irreversible Processes', 'Polyprotic Acids & Salt Hydrolysis', 'Concentration Cells & Electrolysis'] },
    { id: 'ja-chem-inorg', exam: 'JEE Advanced', subject: 'Chemistry', unit: 'Inorganic', title: 'Coordination Chemistry, Metallurgy & Salt Analysis', weightage: 'High', topics: ['Geometrical & Optical Isomerism in Complexes', 'Ellingham Diagram & Extraction Processes', 'Cation & Anion Confirmatory Tests'] },
    { id: 'ja-chem-org-mech', exam: 'JEE Advanced', subject: 'Chemistry', unit: 'Organic', title: 'Reaction Mechanisms, Stereochemistry & Pericyclic Basics', weightage: 'High', topics: ['R/S, E/Z & Conformational Analysis', 'Neighboring Group Participation & Rearrangements', 'Nucleophilic vs Electrophilic Aromatic Substitution'] },
    { id: 'ja-chem-org-synth', exam: 'JEE Advanced', subject: 'Chemistry', unit: 'Organic', title: 'Carbonyls, Enolates, Amines & Carbohydrates', weightage: 'High', topics: ['Intramolecular Aldol & Claisen Condensation', 'Hofmann Bromamide & Gabriel Phthalimide', 'Mutarotation & Osazone Formation'] },

    { id: 'ja-math-algebra', exam: 'JEE Advanced', subject: 'Mathematics', unit: 'Algebra', title: 'Complex Geometry, Matrices & Advanced Probability', weightage: 'High', topics: ['Rotation Formula & Locus in Complex Plane', 'Cayley-Hamilton & Matrix Polynomials', 'Total Probability & Expectation'] },
    { id: 'ja-math-conics', exam: 'JEE Advanced', subject: 'Mathematics', unit: 'Coordinate Geometry', title: 'Conic Sections & Tangents/Normals', weightage: 'High', topics: ['Focal Chord & Reflection Properties', 'Pair of Tangents & Chord of Contact', 'Director Circle & Asymptotes'] },
    { id: 'ja-math-diff', exam: 'JEE Advanced', subject: 'Mathematics', unit: 'Calculus', title: 'Differentiability, Monotonicity & Maxima/Minima', weightage: 'High', topics: ['Piecewise Differentiability & Functional Equations', 'Rolle & Lagrange Mean Value Theorems', 'Global Extrema & Inflection Points'] },
    { id: 'ja-math-int', exam: 'JEE Advanced', subject: 'Mathematics', unit: 'Calculus', title: 'Definite Integrals, Leibnitz Rule & Differential Equations', weightage: 'High', topics: ['Newton-Leibnitz Differentiation Under Integral', 'Limit of a Sum', 'Orthogonal Trajectories & Exact Equations'] },
    { id: 'ja-math-vec3d', exam: 'JEE Advanced', subject: 'Mathematics', unit: 'Vectors & 3D', title: 'Scalar/Vector Triple Products & 3D Planes/Lines', weightage: 'High', topics: ['Reciprocal System of Vectors', 'Tetrahedron Volume & Coplanarity', 'Family of Planes & Image of Point/Line'] },
  ]),

  NEET: withTopics([
    { id: 'neet-phy-kinematics', exam: 'NEET', subject: 'Physics', unit: 'Mechanics', title: 'Units, Measurements & Kinematics', weightage: 'Medium', topics: ['Dimensional Formulae & Error Analysis', 'Motion Under Gravity', 'Projectile Range & Max Height'] },
    { id: 'neet-phy-nlm-wpe', exam: 'NEET', subject: 'Physics', unit: 'Mechanics', title: 'Laws of Motion, Work, Energy & Power', weightage: 'High', topics: ['Newton Laws & Pulley Systems', 'Friction on Horizontal/Inclined Planes', 'Work-Energy & Elastic Collisions'] },
    { id: 'neet-phy-rotation', exam: 'NEET', subject: 'Physics', unit: 'Mechanics', title: 'System of Particles & Rotational Motion', weightage: 'Medium', topics: ['Center of Mass', 'Moment of Inertia of Standard Bodies', 'Conservation of Angular Momentum'] },
    { id: 'neet-phy-thermo', exam: 'NEET', subject: 'Physics', unit: 'Thermal Physics', title: 'Thermodynamics & Kinetic Theory', weightage: 'High', topics: ['Specific Heats Cp & Cv', 'Isothermal & Adiabatic Work', 'RMS Speed & Mean Free Path'] },
    { id: 'neet-phy-electrostatics', exam: 'NEET', subject: 'Physics', unit: 'Electrodynamics', title: 'Electrostatics & Capacitance', weightage: 'High', topics: ['Electric Field & Dipole Potential', 'Gauss Theorem Applications', 'Parallel Plate Capacitor & Energy'] },
    { id: 'neet-phy-current', exam: 'NEET', subject: 'Physics', unit: 'Electrodynamics', title: 'Current Electricity', weightage: 'High', topics: ['Color Code & Series/Parallel Resistors', 'Kirchhoff Laws & Cell EMF/Internal Resistance', 'Wheatstone & Meter Bridge'] },
    { id: 'neet-phy-magnetism', exam: 'NEET', subject: 'Physics', unit: 'Electrodynamics', title: 'Moving Charges, Magnetism & EMI', weightage: 'High', topics: ['Magnetic Field on Axis of Circular Loop', 'Force Between Parallel Currents', 'AC Generator, Transformer & LCR'] },
    { id: 'neet-phy-optics', exam: 'NEET', subject: 'Physics', unit: 'Optics', title: 'Ray & Wave Optics', weightage: 'High', topics: ['Mirror & Thin Lens Formulae', 'Total Internal Reflection & Prism', 'YDSE Fringe Width & Brewster Law'] },
    { id: 'neet-phy-modern', exam: 'NEET', subject: 'Physics', unit: 'Modern Physics', title: 'Dual Nature, Atoms & Nuclei', weightage: 'High', topics: ['Einstein Photoelectric Equation', 'Bohr Radius, Energy & Spectral Series', 'Half-Life & Binding Energy'] },
    { id: 'neet-phy-semiconductors', exam: 'NEET', subject: 'Physics', unit: 'Electronics', title: 'Semiconductor Electronics', weightage: 'High', topics: ['Intrinsic & Extrinsic Semiconductors', 'Forward & Reverse Bias Characteristics', 'Logic Gates Truth Tables'] },

    { id: 'neet-chem-mole', exam: 'NEET', subject: 'Chemistry', unit: 'Physical', title: 'Basic Concepts & Atomic Structure', weightage: 'Foundation', topics: ['Mole Concept & Empirical Formula', 'Bohr Model & de Broglie Relation', 'Quantum Numbers & Aufbau Principle'] },
    { id: 'neet-chem-thermo-eq', exam: 'NEET', subject: 'Chemistry', unit: 'Physical', title: 'Thermodynamics & Equilibrium', weightage: 'High', topics: ['Enthalpy & Gibbs Energy Change', 'Le Chatelier Principle', 'Buffer pH & Solubility Product'] },
    { id: 'neet-chem-solutions', exam: 'NEET', subject: 'Chemistry', unit: 'Physical', title: 'Solutions, Electrochemistry & Kinetics', weightage: 'High', topics: ['Abnormal Molar Mass & van t Hoff Factor', 'Kohlrausch Law & Nernst Equation', 'Half-Life of Zero & First Order Reactions'] },
    { id: 'neet-chem-bonding', exam: 'NEET', subject: 'Chemistry', unit: 'Inorganic', title: 'Chemical Bonding & Periodicity', weightage: 'High', topics: ['Periodic Trends in Atomic Radii & IE', 'VSEPR Shapes & Bond Angles', 'Bond Order via MOT'] },
    { id: 'neet-chem-coord', exam: 'NEET', subject: 'Chemistry', unit: 'Inorganic', title: 'p/d/f-Block & Coordination Compounds', weightage: 'High', topics: ['Oxidation States & Inert Pair Effect', 'Werner Theory & CFT Splitting', 'Color & Magnetic Properties of d-Block'] },
    { id: 'neet-chem-goc', exam: 'NEET', subject: 'Chemistry', unit: 'Organic', title: 'GOC, Hydrocarbons & Haloalkanes', weightage: 'High', topics: ['Acidity/Basicity Order & Carbocation Stability', 'Markovnikov & Anti-Markovnikov Additions', 'SN1 vs SN2 Reactivity'] },
    { id: 'neet-chem-func', exam: 'NEET', subject: 'Chemistry', unit: 'Organic', title: 'Alcohols, Carbonyls, Amines & Biomolecules', weightage: 'High', topics: ['Lucas Test & Reimer-Tiemann Reaction', 'Tollens, Fehling & Aldol Reactions', 'Essential Amino Acids & DNA Bases'] },

    { id: 'neet-bio-living', exam: 'NEET', subject: 'Biology', unit: 'Diversity', title: 'Biological Classification & Plant/Animal Kingdom', weightage: 'High', topics: ['Five Kingdom Classification', 'Algae, Bryophytes, Pteridophytes & Gymnosperms', 'Phylum Features & Symmetry in Animalia'] },
    { id: 'neet-bio-morph', exam: 'NEET', subject: 'Biology', unit: 'Structural Org', title: 'Morphology & Anatomy of Flowering Plants', weightage: 'High', topics: ['Placentation, Aestivation & Floral Formulae', 'Vascular Bundles & Secondary Growth', 'Dicot vs Monocot Root/Stem/Leaf'] },
    { id: 'neet-bio-cell', exam: 'NEET', subject: 'Biology', unit: 'Cell Biology', title: 'Cell: Unit of Life, Cycle & Biomolecules', weightage: 'High', topics: ['Prokaryotic vs Eukaryotic Organelles', 'Mitosis & Meiosis I Stages', 'Enzymes, Proteins & Polysaccharides'] },
    { id: 'neet-bio-plant-phys', exam: 'NEET', subject: 'Biology', unit: 'Plant Physiology', title: 'Photosynthesis, Respiration & Plant Growth', weightage: 'High', topics: ['Light Reaction, C3 & C4 Cycles', 'Glycolysis, Krebs Cycle & ETS', 'Auxin, Gibberellin, Cytokinin, ABA & Ethylene'] },
    { id: 'neet-bio-human-phys', exam: 'NEET', subject: 'Biology', unit: 'Human Physiology', title: 'Breathing, Circulation, Excretion & Neural/Endocrine', weightage: 'High', topics: ['Oxygen Dissociation Curve & Lung Volumes', 'Cardiac Cycle, ECG & Double Circulation', 'Nephron Counter-Current & Endocrine Hormones'] },
    { id: 'neet-bio-repro', exam: 'NEET', subject: 'Biology', unit: 'Reproduction', title: 'Sexual Reproduction in Plants & Humans', weightage: 'High', topics: ['Microsporogenesis & Double Fertilization', 'Gametogenesis & Menstrual Cycle', 'Contraception & ART Methods'] },
    { id: 'neet-bio-genetics', exam: 'NEET', subject: 'Biology', unit: 'Genetics', title: 'Inheritance, Molecular Basis & Evolution', weightage: 'High', topics: ['Mendelian Crosses & Linkage', 'DNA Replication, Transcription & Lac Operon', 'Hardy-Weinberg Principle & Human Evolution'] },
    { id: 'neet-bio-biotech', exam: 'NEET', subject: 'Biology', unit: 'Biotechnology', title: 'Biotechnology Principles & Applications', weightage: 'High', topics: ['Restriction Enzymes, Vectors & PCR', 'Gel Electrophoresis & Bioreactors', 'Bt Crops, RNAi & Gene Therapy'] },
    { id: 'neet-bio-ecology', exam: 'NEET', subject: 'Biology', unit: 'Ecology', title: 'Organisms, Ecosystem & Biodiversity', weightage: 'High', topics: ['Population Interactions & Logistic Growth', 'Ecological Pyramids & Energy Flow', 'Biodiversity Hotspots & In-situ/Ex-situ Conservation'] },
  ]),
};

export function normalizeExamTrack(examType) {
  if (examType === 'NEET') return 'NEET';
  if (examType === 'JEE Advanced') return 'JEE Advanced';
  return 'JEE Main';
}

export function getCatalogForExam(examType) {
  if (examType === 'JEE') {
    return SYLLABUS_CATALOG['JEE Main'];
  }
  return SYLLABUS_CATALOG[normalizeExamTrack(examType)];
}
