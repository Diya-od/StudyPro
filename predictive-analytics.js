/* ============================================
   PREDICTIVE ANALYTICS ENGINE
   Analyzes student data to predict future
   performance across 5 key dimensions
   ============================================ */

const PredictiveAnalytics = {

  // Main: generate all predictions
  generatePredictions() {
    const data = this.gatherData();
    return {
      cgpa: this.predictCGPA(data),
      attendance: this.predictAttendanceRisk(data),
      examReadiness: this.predictExamReadiness(data),
      assignmentRisk: this.predictAssignmentRisk(data),
      codingConsistency: this.predictCodingConsistency(data),
      generatedAt: new Date().toISOString()
    };
  },

  // Gather all relevant data
  gatherData() {
    return {
      attendance: SD.getArray(SD.KEYS.ATTENDANCE),
      assignments: SD.getArray(SD.KEYS.ASSIGNMENTS),
      exams: SD.getArray(SD.KEYS.EXAMS),
      cgpa: SD.get(SD.KEYS.CGPA),
      coding: SD.get(SD.KEYS.CODING),
      studyHours: SD.get(SD.KEYS.STUDY_HOURS),
      streak: SD.getStreak(),
      productivity: SD.get(SD.KEYS.PRODUCTIVITY),
      pomodoro: SD.getArray(SD.KEYS.POMODORO),
      profile: SD.get(SD.KEYS.PROFILE),
    };
  },

  // ─── PREDICTION 1: Expected CGPA ───
  predictCGPA(data) {
    const cgpaData = data.cgpa;
    let score = 0;
    let explanation = '';
    let risk = 'low';

    if (!cgpaData || !cgpaData.cgpa) {
      return {
        label: 'Expected CGPA',
        icon: 'fa-chart-line',
        value: '--',
        displayValue: 'No Data',
        risk: 'unknown',
        explanation: 'Add your semester grades in the CGPA section to get predictions.',
        score: 0
      };
    }

    const currentCGPA = parseFloat(cgpaData.cgpa);
    const semesters = cgpaData.semesters || [];

    // Trend analysis: are grades improving or declining?
    let trend = 0;
    if (semesters.length >= 2) {
      const recent = semesters.slice(-3).map(s => parseFloat(s.sgpa || s.gpa || 0));
      if (recent.length >= 2) {
        const diff = recent[recent.length - 1] - recent[recent.length - 2];
        trend = diff;
      }
    }

    // Factor in attendance (good attendance correlates with better grades)
    let attBonus = 0;
    if (data.attendance.length > 0) {
      const totalPresent = data.attendance.reduce((s, sub) => s + (sub.attended || 0), 0);
      const totalClasses = data.attendance.reduce((s, sub) => s + (sub.total || 0), 0);
      if (totalClasses > 0) {
        const attPct = (totalPresent / totalClasses) * 100;
        if (attPct >= 85) attBonus = 0.15;
        else if (attPct >= 75) attBonus = 0.05;
        else attBonus = -0.2;
      }
    }

    // Factor in study consistency
    let studyBonus = 0;
    if (data.streak >= 14) studyBonus = 0.1;
    else if (data.streak >= 7) studyBonus = 0.05;
    else if (data.streak <= 1) studyBonus = -0.1;

    // Predict next CGPA
    const predicted = Math.min(10, Math.max(0, currentCGPA + trend * 0.5 + attBonus + studyBonus));
    score = Math.round((predicted / 10) * 100);

    if (predicted >= currentCGPA + 0.1) {
      risk = 'low';
      explanation = `Your grades are trending upward. Predicted CGPA: ${predicted.toFixed(2)}. Keep up the consistent effort!`;
    } else if (predicted >= currentCGPA - 0.2) {
      risk = 'medium';
      explanation = `Your CGPA is stable at ${predicted.toFixed(2)}. Increase study hours and attendance to improve.`;
    } else {
      risk = 'high';
      explanation = `Declining trend detected. Predicted CGPA: ${predicted.toFixed(2)}. Focus on attendance and regular study.`;
    }

    return {
      label: 'Expected CGPA',
      icon: 'fa-chart-line',
      value: predicted.toFixed(2),
      displayValue: predicted.toFixed(2) + ' / 10',
      risk,
      explanation,
      score
    };
  },

  // ─── PREDICTION 2: Attendance Risk ───
  predictAttendanceRisk(data) {
    if (!data.attendance || data.attendance.length === 0) {
      return {
        label: 'Attendance Risk',
        icon: 'fa-user-check',
        value: '--',
        displayValue: 'No Data',
        risk: 'unknown',
        explanation: 'Add attendance records to get risk predictions.',
        score: 0
      };
    }

    const totalPresent = data.attendance.reduce((s, sub) => s + (sub.attended || 0), 0);
    const totalClasses = data.attendance.reduce((s, sub) => s + (sub.total || 0), 0);
    const overallPct = totalClasses > 0 ? (totalPresent / totalClasses) * 100 : 0;

    // Find subjects below 75%
    const criticalSubjects = data.attendance.filter(sub => {
      if (!sub.total || sub.total === 0) return false;
      return ((sub.attended || 0) / sub.total) * 100 < 75;
    });

    // Calculate how many classes can be missed before dropping below 75%
    const classesCanMiss = totalClasses > 0
      ? Math.floor((totalPresent - 0.75 * totalClasses) / 0.75)
      : 0;

    let risk, explanation;
    const score = Math.round(Math.min(100, overallPct));

    if (overallPct >= 85) {
      risk = 'low';
      explanation = `Attendance is strong at ${overallPct.toFixed(1)}%. You can miss ~${Math.max(0, classesCanMiss)} more classes safely.`;
    } else if (overallPct >= 75) {
      risk = 'medium';
      explanation = `Attendance at ${overallPct.toFixed(1)}% is borderline. Only ${Math.max(0, classesCanMiss)} classes can be missed.${criticalSubjects.length > 0 ? ' ' + criticalSubjects.length + ' subject(s) below 75%.' : ''}`;
    } else {
      risk = 'high';
      explanation = `Attendance critically low at ${overallPct.toFixed(1)}%. ${criticalSubjects.length} subject(s) below minimum. Attend all upcoming classes immediately.`;
    }

    return {
      label: 'Attendance Risk',
      icon: 'fa-user-check',
      value: overallPct.toFixed(1) + '%',
      displayValue: overallPct.toFixed(1) + '%',
      risk,
      explanation,
      score
    };
  },

  // ─── PREDICTION 3: Exam Readiness ───
  predictExamReadiness(data) {
    const exams = (data.exams || []).filter(e => !e.completed && e.date);
    const now = new Date();
    const upcoming = exams
      .map(e => ({ ...e, daysLeft: Math.ceil((new Date(e.date) - now) / 86400000) }))
      .filter(e => e.daysLeft > 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    if (upcoming.length === 0) {
      return {
        label: 'Exam Readiness',
        icon: 'fa-file-alt',
        value: '--',
        displayValue: 'No Exams',
        risk: 'unknown',
        explanation: 'No upcoming exams found. Add exams to get readiness predictions.',
        score: 0
      };
    }

    const nextExam = upcoming[0];
    let readinessScore = 50; // Base score

    // More days = more time to prepare = higher readiness
    if (nextExam.daysLeft >= 14) readinessScore += 25;
    else if (nextExam.daysLeft >= 7) readinessScore += 15;
    else if (nextExam.daysLeft >= 3) readinessScore += 5;
    else readinessScore -= 15;

    // Study streak contributes to readiness
    if (data.streak >= 7) readinessScore += 15;
    else if (data.streak >= 3) readinessScore += 8;
    else readinessScore -= 5;

    // Attendance in the exam subject
    const examSubject = nextExam.subject || '';
    const subjectAtt = data.attendance.find(a =>
      (a.subject || a.name || '').toLowerCase() === examSubject.toLowerCase()
    );
    if (subjectAtt && subjectAtt.total > 0) {
      const pct = (subjectAtt.attended / subjectAtt.total) * 100;
      if (pct >= 85) readinessScore += 10;
      else if (pct < 65) readinessScore -= 15;
    }

    // Pomodoro/study hours factor
    if (data.pomodoro && data.pomodoro.length > 0) {
      const recentSessions = data.pomodoro.filter(s => {
        const sessionDate = new Date(s.date || s.completedAt);
        return (now - sessionDate) / 86400000 <= 7;
      });
      if (recentSessions.length >= 10) readinessScore += 10;
      else if (recentSessions.length >= 5) readinessScore += 5;
    }

    readinessScore = Math.min(100, Math.max(0, readinessScore));

    let risk, explanation;
    if (readinessScore >= 70) {
      risk = 'low';
      explanation = `Good preparation for ${nextExam.name || nextExam.subject} (${nextExam.daysLeft} days left). Your study consistency is paying off.`;
    } else if (readinessScore >= 45) {
      risk = 'medium';
      explanation = `Moderate readiness for ${nextExam.name || nextExam.subject} (${nextExam.daysLeft} days). Increase study hours and focus on weak topics.`;
    } else {
      risk = 'high';
      explanation = `Low readiness for ${nextExam.name || nextExam.subject} (${nextExam.daysLeft} days). Start intensive preparation immediately.`;
    }

    return {
      label: 'Exam Readiness',
      icon: 'fa-file-alt',
      value: readinessScore + '%',
      displayValue: readinessScore + '%',
      risk,
      explanation,
      score: readinessScore
    };
  },

  // ─── PREDICTION 4: Assignment Deadline Risk ───
  predictAssignmentRisk(data) {
    const assignments = data.assignments || [];
    const pending = assignments.filter(a => !a.completed);

    if (pending.length === 0) {
      return {
        label: 'Assignment Risk',
        icon: 'fa-tasks',
        value: '0',
        displayValue: 'All Clear',
        risk: 'low',
        explanation: 'All assignments are completed. Great work!',
        score: 100
      };
    }

    const now = new Date();
    const overdue = pending.filter(a => a.dueDate && new Date(a.dueDate) < now);
    const dueSoon = pending.filter(a => {
      if (!a.dueDate) return false;
      const daysLeft = Math.ceil((new Date(a.dueDate) - now) / 86400000);
      return daysLeft > 0 && daysLeft <= 3;
    });
    const dueThisWeek = pending.filter(a => {
      if (!a.dueDate) return false;
      const daysLeft = Math.ceil((new Date(a.dueDate) - now) / 86400000);
      return daysLeft > 0 && daysLeft <= 7;
    });

    // Risk scoring (lower is worse)
    let safetyScore = 100;
    safetyScore -= overdue.length * 25;
    safetyScore -= dueSoon.length * 15;
    safetyScore -= dueThisWeek.length * 5;
    safetyScore -= (pending.length - overdue.length - dueSoon.length - dueThisWeek.length) * 2;
    safetyScore = Math.min(100, Math.max(0, safetyScore));

    let risk, explanation;
    if (overdue.length > 0) {
      risk = 'high';
      explanation = `${overdue.length} overdue assignment${overdue.length > 1 ? 's' : ''} and ${dueSoon.length} due within 3 days. Submit overdue work immediately.`;
    } else if (dueSoon.length > 0) {
      risk = 'medium';
      explanation = `${dueSoon.length} assignment${dueSoon.length > 1 ? 's' : ''} due within 3 days. Plan your time to avoid last-minute rush.`;
    } else {
      risk = 'low';
      explanation = `${pending.length} pending assignment${pending.length > 1 ? 's' : ''} with comfortable deadlines. Stay on track.`;
    }

    return {
      label: 'Assignment Risk',
      icon: 'fa-tasks',
      value: pending.length + ' pending',
      displayValue: safetyScore + '%' + ' Safe',
      risk,
      explanation,
      score: safetyScore
    };
  },

  // ─── PREDICTION 5: Coding Consistency ───
  predictCodingConsistency(data) {
    const coding = data.coding;

    if (!coding) {
      return {
        label: 'Coding Consistency',
        icon: 'fa-code',
        value: '--',
        displayValue: 'No Data',
        risk: 'unknown',
        explanation: 'Track your coding progress in the Coding Hub to get consistency predictions.',
        score: 0
      };
    }

    const solved = coding.solved || coding.problemsSolved || coding.totalSolved || 0;
    const target = coding.target || coding.dailyTarget || coding.weeklyTarget || 20;
    const streak = coding.streak || coding.codingStreak || 0;
    const lastActive = coding.lastActive || coding.lastSolved || null;

    // Calculate consistency score
    let consistencyScore = 50;

    // Streak factor
    if (streak >= 14) consistencyScore += 30;
    else if (streak >= 7) consistencyScore += 20;
    else if (streak >= 3) consistencyScore += 10;
    else consistencyScore -= 10;

    // Problems solved vs target
    const completionRatio = target > 0 ? Math.min(1, solved / target) : 0;
    consistencyScore += Math.round(completionRatio * 20);

    // Recency factor
    if (lastActive) {
      const daysSince = Math.ceil((new Date() - new Date(lastActive)) / 86400000);
      if (daysSince <= 1) consistencyScore += 10;
      else if (daysSince <= 3) consistencyScore += 5;
      else if (daysSince > 7) consistencyScore -= 15;
    }

    consistencyScore = Math.min(100, Math.max(0, consistencyScore));

    let risk, explanation;
    if (consistencyScore >= 70) {
      risk = 'low';
      explanation = `Strong coding habit! ${solved} problems solved with a ${streak}-day streak. Keep pushing.`;
    } else if (consistencyScore >= 40) {
      risk = 'medium';
      explanation = `Moderate consistency. ${solved} problems solved. Try to maintain a daily practice routine.`;
    } else {
      risk = 'high';
      explanation = `Coding practice is inconsistent. Resume daily problem solving to stay placement-ready.`;
    }

    return {
      label: 'Coding Consistency',
      icon: 'fa-code',
      value: consistencyScore + '%',
      displayValue: consistencyScore + '%',
      risk,
      explanation,
      score: consistencyScore
    };
  },

  // Get risk color class
  getRiskColor(risk) {
    const colors = { low: 'success', medium: 'warning', high: 'danger', unknown: 'muted' };
    return colors[risk] || 'primary';
  },

  // Get risk label
  getRiskLabel(risk) {
    const labels = { low: 'Low Risk', medium: 'Medium Risk', high: 'High Risk', unknown: 'No Data' };
    return labels[risk] || 'Unknown';
  }
};

window.PredictiveAnalytics = PredictiveAnalytics;
