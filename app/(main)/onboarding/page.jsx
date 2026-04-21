import OnboardingForm from "./_components/onboarding-form";
import { industries } from "@/data/industries";

const OnboardingPage = () => {
  return <OnboardingForm industries={industries} />;
};

export default OnboardingPage;
