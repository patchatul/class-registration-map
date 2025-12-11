import './App.css'
import ClassForm from './ClassForm'
import Sidebar from './Sidebar'
import { useState } from 'react';

function App() {
const [plans, setPlans] = useState(["Plan 1", "Plan 2", "Plan 3"]); //
const [activePlan, setActivePlan] = useState(0);
const [classes, setClasses] = useState([]);


const addPlan = () => {
setPlans([...plans, `Plan ${plans.length + 1}`]);
};


const addClass = (newClass) => {
setClasses([...classes, newClass]); //
};


  return (
    <div className='flex h-screen'>
      <Sidebar 
      plans={plans}
      activePlan={activePlan}
      onSelect={setActivePlan}
      addPlan={addPlan}
      />
      <div className='flex-1 p-4 grid gird-cols-1 lg:grid-cols-2 gap-4'>
        <ClassForm onAdd={addClass}/>
      </div>
    </div>
  )
}

export default App
