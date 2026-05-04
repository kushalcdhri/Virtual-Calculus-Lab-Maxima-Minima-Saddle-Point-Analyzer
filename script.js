/* ===================================
   VIRTUAL CALCULUS LAB - MAIN SCRIPT
   =================================== */

// ===================================
// HELPER FUNCTIONS
// ===================================

/**
 * Safely evaluate mathematical expressions
 * Replaces ^ with ** for exponentiation
 */
function evaluateExpression(expr, x, y) {
    try {
        // Replace ^ with ** for exponentiation
        expr = expr.replace(/\^/g, '**');
        
        // Create a function to evaluate the expression
        const func = Function('x', 'y', 'return ' + expr);
        return func(x, y);
    } catch (e) {
        console.error('Error evaluating expression:', e);
        return NaN;
    }
}

/**
 * Numerical partial derivative using central difference method
 */
function partialDerivative(expr, x, y, variable) {
    const h = 0.0001;
    
    if (variable === 'x') {
        const f1 = evaluateExpression(expr, x + h, y);
        const f2 = evaluateExpression(expr, x - h, y);
        return (f1 - f2) / (2 * h);
    } else {
        const f1 = evaluateExpression(expr, x, y + h);
        const f2 = evaluateExpression(expr, x, y - h);
        return (f1 - f2) / (2 * h);
    }
}

/**
 * Second partial derivative using central difference method
 */
function secondPartialDerivative(expr, x, y, variable1, variable2) {
    const h = 0.0001;
    
    if (variable1 === 'x' && variable2 === 'x') {
        const f1 = evaluateExpression(expr, x + h, y);
        const f2 = evaluateExpression(expr, x, y);
        const f3 = evaluateExpression(expr, x - h, y);
        return (f1 - 2 * f2 + f3) / (h * h);
    } else if (variable1 === 'y' && variable2 === 'y') {
        const f1 = evaluateExpression(expr, x, y + h);
        const f2 = evaluateExpression(expr, x, y);
        const f3 = evaluateExpression(expr, x, y - h);
        return (f1 - 2 * f2 + f3) / (h * h);
    } else {
        // Mixed partial: ∂²f/∂x∂y
        const f1 = evaluateExpression(expr, x + h, y + h);
        const f2 = evaluateExpression(expr, x + h, y - h);
        const f3 = evaluateExpression(expr, x - h, y + h);
        const f4 = evaluateExpression(expr, x - h, y - h);
        return (f1 - f2 - f3 + f4) / (4 * h * h);
    }
}

/**
 * Find critical points using gradient descent approximation
 */
function findCriticalPoints(expr) {
    const criticalPoints = [];
    const step = 0.5;
    const threshold = 0.1;
    
    // Search in a grid
    for (let x = -5; x <= 5; x += 0.5) {
        for (let y = -5; y <= 5; y += 0.5) {
            const fx = Math.abs(partialDerivative(expr, x, y, 'x'));
            const fy = Math.abs(partialDerivative(expr, x, y, 'y'));
            
            // If both partial derivatives are close to zero
            if (fx < threshold && fy < threshold) {
                // Check if this point is already in our list (to avoid duplicates)
                const isDuplicate = criticalPoints.some(point => 
                    Math.abs(point.x - x) < 0.1 && Math.abs(point.y - y) < 0.1
                );
                
                if (!isDuplicate) {
                    const z = evaluateExpression(expr, x, y);
                    criticalPoints.push({
                        x: parseFloat(x.toFixed(4)),
                        y: parseFloat(y.toFixed(4)),
                        z: parseFloat(z.toFixed(4)),
                        fx: parseFloat(fx.toFixed(6)),
                        fy: parseFloat(fy.toFixed(6))
                    });
                }
            }
        }
    }
    
    return criticalPoints;
}

/**
 * Format number to reasonable decimal places
 */
function formatNumber(num) {
    if (!isFinite(num)) return 'undefined';
    if (Math.abs(num) < 0.0001 && num !== 0) return num.toExponential(4);
    return parseFloat(num.toFixed(6));
}

/**
 * Classify critical point using Hessian
 */
function classifyPoint(expr, x, y) {
    const fxx = secondPartialDerivative(expr, x, y, 'x', 'x');
    const fyy = secondPartialDerivative(expr, x, y, 'y', 'y');
    const fxy = secondPartialDerivative(expr, x, y, 'x', 'y');
    
    const D = fxx * fyy - fxy * fxy;
    
    let classification = '';
    let description = '';
    
    if (Math.abs(D) < 0.0001) {
        classification = 'INCONCLUSIVE';
        description = 'Second derivative test is inconclusive';
    } else if (D > 0) {
        if (fxx > 0) {
            classification = 'LOCAL MINIMUM';
            description = 'D > 0 and f_xx > 0';
        } else if (fxx < 0) {
            classification = 'LOCAL MAXIMUM';
            description = 'D > 0 and f_xx < 0';
        }
    } else if (D < 0) {
        classification = 'SADDLE POINT';
        description = 'D < 0 (Mixed behavior)';
    }
    
    return {
        classification,
        description,
        D: formatNumber(D),
        fxx: formatNumber(fxx),
        fyy: formatNumber(fyy),
        fxy: formatNumber(fxy)
    };
}

// ===================================
// MAIN SOLVER FUNCTION
// ===================================

function solveFunction() {
    const functionInput = document.getElementById('functionInput').value.trim();
    
    if (!functionInput) {
        alert('Please enter a function');
        return;
    }
    
    // Show loading spinner
    document.getElementById('loadingSpinner').classList.remove('hidden');
    document.getElementById('stepsContainer').innerHTML = '';
    
    // Simulate processing delay
    setTimeout(() => {
        try {
            // Test if function is valid
            evaluateExpression(functionInput, 1, 1);
            
            // Find critical points
            const criticalPoints = findCriticalPoints(functionInput);
            
            if (criticalPoints.length === 0) {
                document.getElementById('stepsContainer').innerHTML = 
                    '<div class="empty-state"><p>⚠️ No critical points found in the search range. Try a different function.</p></div>';
                document.getElementById('loadingSpinner').classList.add('hidden');
                return;
            }
            
            // Generate step-by-step solution
            const steps = [];
            
            // STEP 1: Input function
            steps.push({
                title: 'Step 1: Input Function',
                content: `f(x, y) = ${functionInput}`,
                description: 'The function we need to analyze for extrema and saddle points'
            });
            
            // STEP 2: First partial derivatives
            const point = criticalPoints[0];
            const fx = partialDerivative(functionInput, point.x, point.y, 'x');
            const fy = partialDerivative(functionInput, point.x, point.y, 'y');
            
            steps.push({
                title: 'Step 2: Calculate First Partial Derivatives',
                content: `∂f/∂x ≈ ${formatNumber(fx)}\n∂f/∂y ≈ ${formatNumber(fy)}`,
                description: 'Using numerical central difference method (h = 0.0001)'
            });
            
            // STEP 3: Find critical points
            const criticalPointsStr = criticalPoints.map(p => 
                `(${p.x}, ${p.y})`
            ).join(', ');
            
            steps.push({
                title: 'Step 3: Find Critical Points',
                content: `Critical Points: ${criticalPointsStr}`,
                description: `Found ${criticalPoints.length} point(s) where ∂f/∂x ≈ 0 and ∂f/∂y ≈ 0`
            });
            
            // STEP 4-N: Analyze each critical point
            criticalPoints.forEach((cp, index) => {
                const fxx = secondPartialDerivative(functionInput, cp.x, cp.y, 'x', 'x');
                const fyy = secondPartialDerivative(functionInput, cp.x, cp.y, 'y', 'y');
                const fxy = secondPartialDerivative(functionInput, cp.x, cp.y, 'x', 'y');
                
                // Second derivatives
                steps.push({
                    title: `Step ${4 + index * 3}: Second Partial Derivatives at (${cp.x}, ${cp.y})`,
                    content: `∂²f/∂x² = ${formatNumber(fxx)}\n∂²f/∂y² = ${formatNumber(fyy)}\n∂²f/∂x∂y = ${formatNumber(fxy)}`,
                    description: 'Components of the Hessian matrix'
                });
                
                // Hessian determinant
                const D = fxx * fyy - fxy * fxy;
                steps.push({
                    title: `Step ${5 + index * 3}: Calculate Hessian Determinant`,
                    content: `D = (∂²f/∂x²)(∂²f/∂y²) - (∂²f/∂x∂y)²\nD = (${formatNumber(fxx)})(${formatNumber(fyy)}) - (${formatNumber(fxy)})²\nD = ${formatNumber(D)}`,
                    description: 'Determinant of the Hessian matrix'
                });
                
                // Classification
                const classification = classifyPoint(functionInput, cp.x, cp.y);
                steps.push({
                    title: `Step ${6 + index * 3}: Classify Critical Point`,
                    content: `Classification: ${classification.classification}\nReason: ${classification.description}`,
                    description: `f(${cp.x}, ${cp.y}) = ${cp.z}`,
                    isResult: true
                });
            });
            
            // Display steps
            displaySteps(steps);
            
            // Plot graph
            plotGraph(functionInput, criticalPoints);
            
            document.getElementById('loadingSpinner').classList.add('hidden');
            
        } catch (error) {
            console.error('Error solving function:', error);
            document.getElementById('stepsContainer').innerHTML = 
                `<div class="empty-state"><p>❌ Error: Invalid function or calculation failed. ${error.message}</p></div>`;
            document.getElementById('loadingSpinner').classList.add('hidden');
        }
    }, 1500);
}

// ===================================
// DISPLAY FUNCTIONS
// ===================================

function displaySteps(steps) {
    const container = document.getElementById('stepsContainer');
    container.innerHTML = '';
    
    steps.forEach((step, index) => {
        const stepCard = document.createElement('div');
        stepCard.className = `step-card ${step.isResult ? 'result-highlight critical-point' : ''}`;
        
        const stepNumber = document.createElement('span');
        stepNumber.className = 'step-number';
        stepNumber.textContent = index + 1;
        
        const stepTitle = document.createElement('div');
        stepTitle.className = 'step-title';
        stepTitle.appendChild(stepNumber);
        
        const titleText = document.createElement('span');
        titleText.textContent = step.title;
        stepTitle.appendChild(titleText);
        
        const stepContent = document.createElement('div');
        stepContent.className = 'step-content step-formula';
        stepContent.textContent = step.content;
        
        const stepDesc = document.createElement('div');
        stepDesc.className = 'step-description';
        stepDesc.textContent = step.description;
        
        stepCard.appendChild(stepTitle);
        stepCard.appendChild(stepContent);
        stepCard.appendChild(stepDesc);
        
        container.appendChild(stepCard);
    });
}

function plotGraph(expr, criticalPoints) {
    const x = [];
    const y = [];
    const z = [];
    
    // Generate grid for surface
    const resolution = 20;
    const range = 5;
    
    for (let i = -range; i <= range; i += (2 * range) / resolution) {
        for (let j = -range; j <= range; j += (2 * range) / resolution) {
            x.push(i);
            y.push(j);
            const value = evaluateExpression(expr, i, j);
            z.push(isFinite(value) ? value : null);
        }
    }
    
    // Create 3D surface trace
    const gridX = [];
    const gridY = [];
    const gridZ = [];
    
    for (let i = -range; i <= range; i += (2 * range) / (resolution / 2)) {
        const row_x = [];
        const row_y = [];
        const row_z = [];
        
        for (let j = -range; j <= range; j += (2 * range) / (resolution / 2)) {
            row_x.push(i);
            row_y.push(j);
            const value = evaluateExpression(expr, i, j);
            row_z.push(isFinite(value) ? value : null);
        }
        
        gridX.push(row_x);
        gridY.push(row_y);
        gridZ.push(row_z);
    }
    
    const surface = {
        x: gridX,
        y: gridY,
        z: gridZ,
        type: 'surface',
        colorscale: [[0, '#7c3aed'], [0.5, '#1a1f3a'], [1, '#06b6d4']],
        showscale: true
    };
    
    const traces = [surface];
    
    // Add critical points as scatter plot
    if (criticalPoints.length > 0) {
        const cpX = criticalPoints.map(p => p.x);
        const cpY = criticalPoints.map(p => p.y);
        const cpZ = criticalPoints.map(p => p.z);
        
        const scatter = {
            x: cpX,
            y: cpY,
            z: cpZ,
            mode: 'markers+text',
            type: 'scatter3d',
            marker: {
                size: 8,
                color: '#06b6d4',
                symbol: 'diamond',
                line: {
                    color: '#7c3aed',
                    width: 2
                }
            },
            text: criticalPoints.map((p, i) => `CP${i + 1}`),
            textposition: 'top center',
            textfont: {
                size: 10,
                color: '#06b6d4'
            }
        };
        
        traces.push(scatter);
    }
    
    const layout = {
        title: {
            text: `3D Surface: f(x, y) = ${expr}`,
            font: { color: '#ffffff', size: 16 }
        },
        scene: {
            xaxis: { backgroundcolor: 'rgba(0,0,0,0.2)', gridcolor: 'rgba(124,58,237,0.2)', title: 'x' },
            yaxis: { backgroundcolor: 'rgba(0,0,0,0.2)', gridcolor: 'rgba(124,58,237,0.2)', title: 'y' },
            zaxis: { backgroundcolor: 'rgba(0,0,0,0.2)', gridcolor: 'rgba(124,58,237,0.2)', title: 'f(x,y)' },
            bgcolor: '#1a1f3a'
        },
        paper_bgcolor: '#0f172a',
        plot_bgcolor: '#0f172a',
        margin: { l: 0, r: 0, t: 40, b: 0 }
    };
    
    Plotly.newPlot('plotlyGraph', traces, layout, { responsive: true });
}

function clearResults() {
    document.getElementById('functionInput').value = '';
    document.getElementById('stepsContainer').innerHTML = 
        '<div class="empty-state"><p>👆 Enter a function and click "Solve" to see detailed steps</p></div>';
    
    if (document.getElementById('plotlyGraph').data) {
        Plotly.purge('plotlyGraph');
    }
}

// ===================================
// EXAMPLE LOADER
// ===================================

function loadExample(value) {
    if (value) {
        document.getElementById('functionInput').value = value;
    }
}

// ===================================
// ACCORDION TOGGLE
// ===================================

function toggleAccordion(header) {
    const item = header.parentElement;
    const isActive = item.classList.contains('active');
    
    // Close all accordion items
    document.querySelectorAll('.accordion-item').forEach(i => {
        i.classList.remove('active');
    });
    
    // Open the clicked one if it wasn't active
    if (!isActive) {
        item.classList.add('active');
    }
}

// ===================================
// TEST QUESTIONS
// ===================================

const pretestQuestions = [
    {
        question: 'What does ∂f/∂x represent?',
        options: [
            'Rate of change with respect to x',
            'Total derivative of f',
            'Product of f and x',
            'Integral of f with respect to x'
        ],
        correct: 0
    },
    {
        question: 'Critical points occur where:',
        options: [
            '∂f/∂x > 0 or ∂f/∂y > 0',
            '∂f/∂x = 0 and ∂f/∂y = 0',
            'f(x,y) = 0',
            '∂²f/∂x² = 0'
        ],
        correct: 1
    },
    {
        question: 'If D > 0 and f_xx > 0, the critical point is a:',
        options: [
            'Saddle point',
            'Local maximum',
            'Local minimum',
            'Inflection point'
        ],
        correct: 2
    },
    {
        question: 'What is the Hessian matrix used for?',
        options: [
            'Calculating first derivatives',
            'Classifying critical points',
            'Integrating functions',
            'Computing gradients'
        ],
        correct: 1
    },
    {
        question: 'A saddle point has:',
        options: [
            'D > 0',
            'D < 0',
            'D = 0',
            'f_xx = 0'
        ],
        correct: 1
    }
];

const posttestQuestions = [
    {
        question: 'For f(x,y) = x² + y², the critical point is:',
        options: [
            '(1, 1)',
            '(0, 0)',
            '(1, 0)',
            '(-1, -1)'
        ],
        correct: 1
    },
    {
        question: 'The Hessian determinant formula is:',
        options: [
            'D = ∂f/∂x + ∂f/∂y',
            'D = (∂²f/∂x²)(∂²f/∂y²) - (∂²f/∂x∂y)²',
            'D = ∂²f/∂x² × ∂²f/∂y²',
            'D = √(∂²f/∂x² + ∂²f/∂y²)'
        ],
        correct: 1
    },
    {
        question: 'Which function has a saddle point at origin?',
        options: [
            'x² + y²',
            'x² - y²',
            '-x² - y²',
            'x² + 2y²'
        ],
        correct: 1
    },
    {
        question: 'Central difference method uses:',
        options: [
            'Exact analytical derivatives',
            'Numerical approximation with h',
            'Taylor series only',
            'L\'Hôpital\'s rule'
        ],
        correct: 1
    },
    {
        question: 'A local minimum requires:',
        options: [
            'D < 0',
            'D > 0 and f_xx < 0',
            'D > 0 and f_xx > 0',
            'D = 0 and f_yy > 0'
        ],
        correct: 2
    },
    {
        question: 'The gradient vector ∇f points in the direction of:',
        options: [
            'Steepest descent',
            'Steepest ascent',
            'Constant function value',
            'Maximum curvature'
        ],
        correct: 1
    }
];

// ===================================
// TEST INITIALIZATION
// ===================================

function initializeTests() {
    initializeTest('pretest', pretestQuestions);
    initializeTest('posttest', posttestQuestions);
}

function initializeTest(testType, questions) {
    const containerId = testType + 'Container';
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    questions.forEach((q, index) => {
        const questionCard = document.createElement('div');
        questionCard.className = 'question-card';
        questionCard.id = `${testType}-q${index}`;
        
        const questionNum = document.createElement('div');
        questionNum.className = 'question-number';
        questionNum.textContent = `Q${index + 1} / ${questions.length}`;
        
        const questionText = document.createElement('div');
        questionText.className = 'question-text';
        questionText.textContent = q.question;
        
        const optionsGrid = document.createElement('div');
        optionsGrid.className = 'options-grid';
        
        q.options.forEach((option, optIndex) => {
            const button = document.createElement('button');
            button.className = 'option-button';
            button.textContent = option;
            button.onclick = () => selectAnswer(testType, index, optIndex, q.correct);
            button.id = `${testType}-q${index}-opt${optIndex}`;
            optionsGrid.appendChild(button);
        });
        
        questionCard.appendChild(questionNum);
        questionCard.appendChild(questionText);
        questionCard.appendChild(optionsGrid);
        container.appendChild(questionCard);
    });
    
    // Add submit button
    const submitButton = document.createElement('button');
    submitButton.className = 'btn btn-primary';
    submitButton.style.marginTop = '2rem';
    submitButton.textContent = 'Submit Test';
    submitButton.onclick = () => submitTest(testType, questions.length);
    container.appendChild(submitButton);
}

let testAnswers = { pretest: {}, posttest: {} };

function selectAnswer(testType, questionIndex, optionIndex, correctIndex) {
    // Mark this question as answered
    testAnswers[testType][questionIndex] = { selected: optionIndex, correct: correctIndex };
    
    // Update button styles
    const buttons = document.querySelectorAll(`#${testType}-q${questionIndex} .option-button`);
    buttons.forEach((btn, idx) => {
        btn.classList.remove('selected');
        if (idx === optionIndex) {
            btn.classList.add('selected');
        }
    });
}

function submitTest(testType, totalQuestions) {
    // Count correct answers
    let correctCount = 0;
    
    for (let i = 0; i < totalQuestions; i++) {
        if (testAnswers[testType][i] && testAnswers[testType][i].selected === testAnswers[testType][i].correct) {
            correctCount++;
        }
    }
    
    const percentage = Math.round((correctCount / totalQuestions) * 100);
    
    // Display result
    const resultDiv = document.getElementById(testType + 'Result');
    const scoreSpan = document.getElementById(testType + 'Score');
    const messageSpan = document.getElementById(testType + 'Message');
    
    scoreSpan.textContent = percentage;
    
    if (percentage >= 80) {
        messageSpan.textContent = `Excellent! You scored ${correctCount}/${totalQuestions}. You have a strong understanding! 🌟`;
    } else if (percentage >= 60) {
        messageSpan.textContent = `Good! You scored ${correctCount}/${totalQuestions}. Review the theory section for improvement. 📚`;
    } else {
        messageSpan.textContent = `You scored ${correctCount}/${totalQuestions}. Study the concepts more carefully. 💪`;
    }
    
    // Show results, hide container
    document.getElementById(testType + 'Container').style.display = 'none';
    resultDiv.classList.remove('hidden');
}

function resetPreTest() {
    testAnswers.pretest = {};
    document.getElementById('pretestResult').classList.add('hidden');
    document.getElementById('pretestContainer').style.display = 'grid';
    initializeTest('pretest', pretestQuestions);
}

function resetPostTest() {
    testAnswers.posttest = {};
    document.getElementById('posttestResult').classList.add('hidden');
    document.getElementById('posttestContainer').style.display = 'grid';
    initializeTest('posttest', posttestQuestions);
}

// ===================================
// INITIALIZATION ON PAGE LOAD
// ===================================

document.addEventListener('DOMContentLoaded', function() {
    initializeTests();
    
    // Set default function
    document.getElementById('functionInput').value = 'x**2 + y**2';
});
